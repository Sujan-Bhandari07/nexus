import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Notification } from './schemas/notification.schema';

@Injectable()
export class AppService {
  constructor(
    @InjectModel(Notification.name)
    private readonly notificationModel: Model<Notification>,
  ) {}

  async create(data: Record<string, unknown>) {
    if (!data.userId || !data.type || !data.title) {
      throw new ForbiddenException("Notification requires userId, type and title.");
    }
    const eventId = typeof data.eventId === "string" ? data.eventId : undefined;
    if (eventId) return this.notificationModel.findOneAndUpdate({ eventId }, { $setOnInsert: data }, { upsert: true, new: true });
    return this.notificationModel.create(data);
  }

  async list(data: { userId: string; unreadOnly?: boolean; page?: number; limit?: number }) {
    const page = Math.max(1, data.page ?? 1);
    const limit = Math.min(100, Math.max(1, data.limit ?? 20));
    const filter: Record<string, unknown> = { userId: data.userId };
    if (data.unreadOnly) filter.readAt = null;
    const [items, total] = await Promise.all([
      this.notificationModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      this.notificationModel.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }

  async unreadCount(userId: string) {
    return { count: await this.notificationModel.countDocuments({ userId, readAt: null }) };
  }

  async markRead(data: { userId: string; notificationId: string }) {
    const notification = await this.notificationModel.findOneAndUpdate(
      { _id: data.notificationId, userId: data.userId },
      { readAt: new Date() },
      { new: true },
    );
    if (!notification) throw new NotFoundException("Notification not found.");
    return notification;
  }

  async markAllRead(userId: string) {
    const result = await this.notificationModel.updateMany(
      { userId, readAt: null },
      { readAt: new Date() },
    );
    return { updated: result.modifiedCount };
  }

  async delete(data: { userId: string; notificationId: string }) {
    const result = await this.notificationModel.deleteOne({ _id: data.notificationId, userId: data.userId });
    if (!result.deletedCount) throw new NotFoundException("Notification not found.");
    return { deleted: true };
  }
}
