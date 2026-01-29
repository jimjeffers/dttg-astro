import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
  const posts = await getCollection('blog', ({ data }) => data.published !== false);

  const sortedPosts = posts.sort((a, b) => {
    const dateA = a.data.pubDate?.valueOf() || 0;
    const dateB = b.data.pubDate?.valueOf() || 0;
    return dateB - dateA;
  });

  return rss({
    title: 'DontTrustThisGuy.com',
    description: 'The personal blog of Jim Jeffers.',
    site: context.site!,
    items: sortedPosts.slice(0, 20).map((post) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.excerpt || '',
      link: post.data.permalink || `/${post.id}/`,
    })),
    customData: `<language>en-us</language>`,
  });
}
