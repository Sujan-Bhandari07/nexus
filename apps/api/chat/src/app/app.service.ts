import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Conversation } from './schemas/conversation.schema';
import { Message } from './schemas/message.schema';

@Injectable()
export class AppService {
  constructor(
    @InjectModel(Conversation.name) private readonly conversationModel: Model<Conversation>,
    @InjectModel(Message.name) private readonly messageModel: Model<Message>,
  ) {}

  async createConversation(data: { type: "organization" | "project" | "direct"; name?: string; ownerId: string; memberIds: string[]; organizationId?: string; projectId?: string }) {
    const members = Array.from(new Set([data.ownerId, ...data.memberIds]));
    if (data.type !== "direct" && data.type !== "organization" && data.type !== "project") {
      throw new ForbiddenException("Invalid conversation type.");
    }
    return this.conversationModel.create({ ...data, memberIds: members });
  }

  async listConversations(userId: string) {
    return this.conversationModel.find({ memberIds: userId }).sort({ updatedAt: -1 }).lean();
  }

  async sendMessage(data: { conversationId: string; senderId: string; content: string; replyTo?: string }) {
    if (!data.content.trim()) throw new ForbiddenException("Message cannot be empty.");
    const conversation = await this.conversationModel.findById(data.conversationId).lean();
    if (!conversation) throw new NotFoundException("Conversation not found.");
    if (!conversation.memberIds.includes(data.senderId)) throw new ForbiddenException("User is not a conversation member.");
    const message = await this.messageModel.create({
      conversationId: data.conversationId,
      senderId: data.senderId,
      content: data.content.trim(),
      replyTo: data.replyTo ? new Types.ObjectId(data.replyTo) : null,
    });
    await this.conversationModel.findByIdAndUpdate(data.conversationId, { updatedAt: new Date() });
    return message;
  }

  async listMessages(data: { conversationId: string; userId: string; page?: number; limit?: number }) {
    const conversation = await this.conversationModel.findById(data.conversationId).lean();
    if (!conversation) throw new NotFoundException("Conversation not found.");
    if (!conversation.memberIds.includes(data.userId)) throw new ForbiddenException("User is not a conversation member.");
    const page = Math.max(1, data.page ?? 1);
    const limit = Math.min(100, Math.max(1, data.limit ?? 50));
    const filter = { conversationId: data.conversationId, deletedAt: null };
    const [items, total] = await Promise.all([
      this.messageModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      this.messageModel.countDocuments(filter),
    ]);
    return { items: items.reverse(), total, page, limit };
  }

  async editMessage(data: { messageId: string; userId: string; content: string }) {
    if (!data.content.trim()) throw new ForbiddenException("Message cannot be empty.");
    const message = await this.messageModel.findOneAndUpdate(
      { _id: data.messageId, senderId: data.userId, deletedAt: null },
      { content: data.content.trim(), editedAt: new Date() },
      { new: true },
    );
    if (!message) throw new NotFoundException("Message not found or not owned by user.");
    return message;
  }

  async deleteMessage(data: { messageId: string; userId: string }) {
    const message = await this.messageModel.findOneAndUpdate(
      { _id: data.messageId, senderId: data.userId, deletedAt: null },
      { deletedAt: new Date() },
      { new: true },
    );
    if (!message) throw new NotFoundException("Message not found or not owned by user.");
    return { deleted: true };
  }

  async joinConversation(data: { conversationId: string; userId: string }) {
    const conversation = await this.conversationModel.findById(data.conversationId).lean();
    if (!conversation) throw new NotFoundException("Conversation not found.");
    if (!conversation.memberIds.includes(data.userId)) throw new ForbiddenException("User is not a conversation member.");
    return { joined: true, conversationId: data.conversationId };
  }

  async markRead(data: { conversationId: string; userId: string }) {
    const joined = await this.joinConversation(data);
    await this.messageModel.updateMany(
      { conversationId: data.conversationId, deletedAt: null, readBy: { $ne: data.userId } },
      { $addToSet: { readBy: data.userId } },
    );
    const unreadCount = await this.messageModel.countDocuments({
      conversationId: data.conversationId,
      deletedAt: null,
      senderId: { $ne: data.userId },
      readBy: { $ne: data.userId },
    });
    return { ...joined, unreadCount };
  }
}
