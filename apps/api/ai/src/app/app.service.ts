import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AiConversation } from './schemas/ai-conversation.schema';
import { AiMessage } from './schemas/ai-message.schema';
import { AiDocument } from './schemas/ai-document.schema';
import { Inject } from '@nestjs/common';
import { REDIS_CLIENT } from '@nexus/redis';
import Redis from 'ioredis';
import { QdrantClient } from '@qdrant/js-client-rest';
import { createHash, randomUUID } from 'crypto';

@Injectable()
export class AppService {
  constructor(
    @InjectModel(AiConversation.name) private readonly conversationModel: Model<AiConversation>,
    @InjectModel(AiMessage.name) private readonly messageModel: Model<AiMessage>,
    @InjectModel(AiDocument.name) private readonly documentModel: Model<AiDocument>,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  private validateUser(userId: string) {
    if (!userId?.trim()) throw new BadRequestException("Authenticated user is required.");
  }

  async chat(data: { userId: string; message: string; conversationId?: string; organizationId?: string; projectId?: string }) {
    this.validateUser(data.userId);
    if (!data.message?.trim()) throw new BadRequestException("Message cannot be empty.");

    let conversation;
    if (data.conversationId) {
      conversation = await this.conversationModel.findOne({ _id: data.conversationId, ownerId: data.userId });
      if (!conversation) throw new NotFoundException("AI conversation not found.");
    } else {
      conversation = await this.conversationModel.create({
        ownerId: data.userId,
        organizationId: data.organizationId ?? null,
        projectId: data.projectId ?? null,
        title: data.message.trim().slice(0, 80),
      });
    }

    await this.messageModel.create({
      conversationId: String(conversation._id),
      role: "user",
      content: data.message.trim(),
    });

    const history = await this.messageModel.find({ conversationId: String(conversation._id) })
      .sort({ createdAt: 1 }).limit(30).lean();
    const answer = await this.callGroq(history.map((message) => ({ role: message.role, content: message.content })), data);
    await this.messageModel.create({
      conversationId: String(conversation._id),
      role: "assistant",
      content: answer,
    });

    return { conversationId: String(conversation._id), answer };
  }

  private async callGroq(messages: Array<{ role: "user" | "assistant" | "system"; content: string }>, context: Record<string, unknown>) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return "AI is not configured. Set GROQ_API_KEY to enable Nexus AI responses.";
    }
    const system = [
      "You are Nexus AI, a secure role-aware team assistant.",
      "Use only authenticated context and authorized read-only operations.",
      "Never claim private or write operations succeeded unless a backend result confirms it.",
      context.organizationId ? `Authorized organization scope: ${context.organizationId}` : "No organization scope.",
      context.projectId ? `Authorized project scope: ${context.projectId}` : "No project scope.",
    ].join("\n");
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [{ role: "system", content: system }, ...messages],
        temperature: 0.2,
      }),
    });
    if (!response.ok) {
      const detail = await response.text();
      throw new BadRequestException(`Groq request failed (${response.status}): ${detail.slice(0, 300)}`);
    }
    const result = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    return result.choices?.[0]?.message?.content?.trim() || "I could not generate a response.";
  }

  async listConversations(userId: string) {
    this.validateUser(userId);
    return this.conversationModel.find({ ownerId: userId }).sort({ updatedAt: -1 }).lean();
  }

  async getConversation(data: { userId: string; conversationId: string }) {
    this.validateUser(data.userId);
    const conversation = await this.conversationModel.findOne({ _id: data.conversationId, ownerId: data.userId }).lean();
    if (!conversation) throw new NotFoundException("AI conversation not found.");
    const messages = await this.messageModel.find({ conversationId: data.conversationId }).sort({ createdAt: 1 }).lean();
    return { conversation, messages };
  }

  async deleteConversation(data: { userId: string; conversationId: string }) {
    this.validateUser(data.userId);
    const conversation = await this.conversationModel.findOneAndDelete({ _id: data.conversationId, ownerId: data.userId });
    if (!conversation) throw new NotFoundException("AI conversation not found.");
    await this.messageModel.deleteMany({ conversationId: data.conversationId });
    return { deleted: true };
  }

  async webSearch(data: { userId: string; query: string; organizationId?: string }) {
    this.validateUser(data.userId);
    const query = data.query?.trim();
    if (!query) throw new BadRequestException("Search query is required.");
    const apiKey = process.env.TAVILY_API_KEY;
    if (!apiKey) throw new BadRequestException("TAVILY_API_KEY is not configured.");
    const cacheKey = `ai:tavily:${createHash("sha256").update(query).digest("hex")}`;
    try {
      const cached = await this.redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch {
      // Cache is optional; continue with Tavily when Redis is unavailable.
    }
    const response = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        max_results: 5,
        include_answer: true,
      }),
    });
    if (!response.ok) throw new BadRequestException(`Tavily request failed (${response.status}).`);
    const result = await response.json();
    try {
      await this.redis.set(cacheKey, JSON.stringify(result), "EX", 300);
    } catch {
      // Cache failure must not fail web research.
    }
    return result;
  }

  async ragSearch(data: { userId: string; query: string; organizationId?: string; projectId?: string }) {
    this.validateUser(data.userId);
    if (!data.query?.trim()) throw new BadRequestException("Search query is required.");
    if (!data.organizationId) throw new BadRequestException("Organization scope is required for RAG search.");
    const qdrantUrl = process.env.QDRANT_URL;
    if (!qdrantUrl) throw new BadRequestException("QDRANT_URL is not configured.");
    const vector = await this.embed([data.query]);
    const qdrant = new QdrantClient({ url: qdrantUrl, apiKey: process.env.QDRANT_API_KEY });
    const collection = process.env.QDRANT_COLLECTION || "nexus_knowledge";
    const filter: Record<string, unknown> = {
      must: [{ key: "organizationId", match: { value: data.organizationId } }],
    };
    if (data.projectId) {
      (filter.must as unknown[]).push({ key: "projectId", match: { value: data.projectId } });
    }
    const result = await qdrant.query(collection, {
      query: vector[0],
      limit: 8,
      with_payload: true,
      filter: filter as never,
    });
    return result.points.map((item) => ({
      score: item.score,
      text: item.payload?.text,
      metadata: item.payload,
    }));
  }

  private async embed(texts: string[]): Promise<number[][]> {
    const provider = process.env.EMBEDDING_PROVIDER || "openai";
    const apiKey = process.env.EMBEDDING_API_KEY;
    if (!apiKey) throw new BadRequestException("EMBEDDING_API_KEY is not configured.");
    const endpoint = process.env.EMBEDDING_API_URL ||
      (provider === "huggingface"
        ? "https://api-inference.huggingface.co/pipeline/feature-extraction"
        : "https://api.openai.com/v1/embeddings");
    const body = provider === "huggingface"
      ? { inputs: texts }
      : { model: process.env.EMBEDDING_MODEL || "text-embedding-3-small", input: texts };
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new BadRequestException(`Embedding provider failed (${response.status}).`);
    const result = await response.json() as
      | { data?: Array<{ embedding: number[] }> }
      | number[][]
      | number[];
    if (Array.isArray(result) && Array.isArray(result[0])) return result as number[][];
    if ("data" in result && result.data) return result.data.map((item) => item.embedding);
    if (Array.isArray(result) && typeof result[0] === "number") return [result as number[]];
    throw new BadRequestException("Embedding provider returned an unsupported response.");
  }

  async ingestDocument(data: { userId: string; name: string; text: string; documentType?: string; organizationId: string; projectId?: string }) {
    this.validateUser(data.userId);
    if (!data.organizationId) throw new BadRequestException("Organization scope is required.");
    if (!data.text?.trim()) throw new BadRequestException("Document text is required.");
    const document = await this.documentModel.create({
      ownerId: data.userId,
      organizationId: data.organizationId,
      projectId: data.projectId ?? null,
      name: data.name,
      text: data.text,
      documentType: data.documentType || "text",
      visibility: data.projectId ? "project" : "organization",
      indexingStatus: "PENDING",
    });
    try {
      const chunks = this.chunkText(data.text, 1200, 150);
      const vectors = await this.embed(chunks);
      const qdrantUrl = process.env.QDRANT_URL;
      if (!qdrantUrl) throw new BadRequestException("QDRANT_URL is not configured.");
      const qdrant = new QdrantClient({ url: qdrantUrl, apiKey: process.env.QDRANT_API_KEY });
      const collection = process.env.QDRANT_COLLECTION || "nexus_knowledge";
      await qdrant.getCollection(collection).catch(async () => {
        await qdrant.createCollection(collection, { vectors: { size: vectors[0].length, distance: "Cosine" } });
      });
      const pointIds = chunks.map(() => randomUUID());
      await qdrant.upsert(collection, {
        points: chunks.map((text, index) => ({
          id: pointIds[index],
          vector: vectors[index],
          payload: {
            text,
            organizationId: data.organizationId,
            projectId: data.projectId ?? null,
            documentId: String(document._id),
            ownerId: data.userId,
            visibility: data.projectId ? "project" : "organization",
            documentType: data.documentType || "text",
          },
        })),
      });
      await this.documentModel.findByIdAndUpdate(document._id, {
        indexingStatus: "INDEXED",
        indexingError: null,
        qdrantPointIds: pointIds,
      });
      return { documentId: String(document._id), chunks: chunks.length, indexed: true };
    } catch (error) {
      await this.documentModel.findByIdAndUpdate(document._id, {
        indexingStatus: "FAILED",
        indexingError: error instanceof Error ? error.message : "Indexing failed",
      });
      throw error;
    }
  }

  async deleteDocument(data: { userId: string; documentId: string; organizationId: string }) {
    this.validateUser(data.userId);
    const document = await this.documentModel.findOne({
      _id: data.documentId,
      ownerId: data.userId,
      organizationId: data.organizationId,
    });
    if (!document) throw new NotFoundException("Document not found.");
    const qdrantUrl = process.env.QDRANT_URL;
    if (qdrantUrl && document.qdrantPointIds?.length) {
      const qdrant = new QdrantClient({ url: qdrantUrl, apiKey: process.env.QDRANT_API_KEY });
      await qdrant.delete(process.env.QDRANT_COLLECTION || "nexus_knowledge", {
        points: document.qdrantPointIds,
      });
    }
    await this.documentModel.findByIdAndDelete(document._id);
    return { deleted: true };
  }

  private chunkText(text: string, chunkSize: number, overlap: number): string[] {
    const chunks: string[] = [];
    let start = 0;
    while (start < text.length) {
      const chunk = text.slice(start, start + chunkSize).trim();
      if (chunk) chunks.push(chunk);
      start += chunkSize - overlap;
    }
    return chunks;
  }
}
