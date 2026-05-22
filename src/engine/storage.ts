import { AnalysisResult } from './analyzer.js';

interface RedisClient {
  set(
    key: string,
    value: string,
    options?: { expiration?: number }
  ): Promise<void>;
  get(key: string): Promise<string | null | undefined>;
}

/**
 * HealthGuard Redis Wrapper
 * Skor ve gerekçelerin kalıcılığını (state) yönetir.
 */
export class HealthGuardStorage {
  // Not: Devvit Web API içerisinde Redis doğrudan Devvit Context'ten sağlanır.
  // Bu sınıf, Redis çağrılarını standartlaştırır.
  private redisClient: RedisClient;

  constructor(redisClient: RedisClient) {
    this.redisClient = redisClient;
  }

  /**
   * Post veya Yorum'un risk skorunu saklar
   */
  async saveRiskScore(thingId: string, result: AnalysisResult) {
    const key = `score:${thingId}`;
    const data = JSON.stringify(result);
    // 30 gün boyunca sakla (TTL: 30 * 24 * 60 * 60)
    await this.redisClient.set(key, data, { expiration: 2592000 });
  }

  /**
   * Risk skorunu getir
   */
  async getRiskScore(thingId: string): Promise<AnalysisResult | null> {
    const key = `score:${thingId}`;
    const data = await this.redisClient.get(key);
    if (!data) return null;
    return JSON.parse(data);
  }

  /**
   * Moderatör ayarlarlarını getir
   */
  async getSettings(subredditId: string) {
    const key = `cfg:${subredditId}`;
    const data = await this.redisClient.get(key);
    return data ? JSON.parse(data) : null;
  }
}
