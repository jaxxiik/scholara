import { contentRepository as repo } from '../repositories/content';
import { revalidate } from './revalidate';
import type { FaqEntry } from '@scholara/shared';
export const contentService = {
  faqs: repo.faqs,
  inquiry: repo.inquiry,
  inquiries: repo.inquiries,
  resolve: repo.resolve,
  async faq(input: Omit<FaqEntry, 'id'>, id?: string) {
    const item = await repo.faq(input, id);
    await revalidate();
    return item;
  },
  async deleteFaq(id: string) {
    await repo.deleteFaq(id);
    await revalidate();
  },
};
