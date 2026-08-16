import { NotificationsRepository } from './notifications.repository.js';
import type{ CreateNotificationDto, BroadcastNotificationDto } from './notifications.dto.js';
import { emitNotification } from '../../socket/socket.js';

export class NotificationsService {
  private readonly repo = new NotificationsRepository();

  async listForUser(userId: number) {
    return this.repo.listForUser(userId);
  }

  async create(dto: CreateNotificationDto) {
    const notification = await this.repo.create({
      user_id: dto.userId,
      type: dto.type,
      title: dto.title,
      message: dto.message,
      related_entity_type: dto.relatedEntityType ?? null,
      related_entity_id: dto.relatedEntityId ?? null,
    });
    emitNotification(dto.userId, notification);
    return notification;
  }

  /** Sends the same notification to every player + adjoint on a team (match convocation, new training...). */
  async broadcastToTeam(dto: BroadcastNotificationDto) {
    const memberIds = await this.repo.getTeamMemberIds(dto.teamId);
    const created = [];
    for (const userId of memberIds) {
      const notification = await this.repo.create({
        user_id: userId,
        type: dto.type,
        title: dto.title,
        message: dto.message,
        related_entity_type: 'team',
        related_entity_id: dto.teamId,
      });
      emitNotification(userId, notification);
      created.push(notification);
    }
    return created;
  }

  async markAsRead(id: number, userId: number) {
    await this.repo.markAsRead(id, userId);
  }

  async markAllAsRead(userId: number) {
    await this.repo.markAllAsRead(userId);
  }

  async registerPushToken(userId: number, token: string, platform?: string) {
    await this.repo.registerPushToken(userId, token, platform);
  }
}
