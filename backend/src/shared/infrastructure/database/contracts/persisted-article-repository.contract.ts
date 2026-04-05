import type { Repository } from './repository.contract';
import type { PersistedAuthor } from './persisted-author-repository.contract';
import type { PersistedMediaOutlet } from './persisted-media-outlet-repository.contract';

export interface PersistedArticle {
  id?: string;
  vectorKey: string;
  url: string;
  sourceId: string | null;
  title: string;
  description: string | null;
  imageUrl: string | null;
  content: string | null;
  publishedAt: Date;
  ingestedAt: Date;
  author: PersistedAuthor | null;
  mediaOutlet: PersistedMediaOutlet;
}

export interface PersistedArticleRepositoryContract extends Repository<PersistedArticle> {
  findByVectorKey(vectorKey: string): Promise<PersistedArticle | null>;
  findByUrl(url: string): Promise<PersistedArticle | null>;
  findByUrls(urls: string[]): Promise<PersistedArticle[]>;
}
