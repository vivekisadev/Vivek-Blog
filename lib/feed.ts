import { Feed } from 'feed';
import fs from 'fs';
import { getAllPosts, Post } from './posts';
import { AUTHOR_EMAIL, AUTHOR_NAME, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from './seo';

export async function generateRssFeed() {
  const posts = await getAllPosts();
  const siteURL = SITE_URL;
  const date = new Date();

  const author = {
    name: AUTHOR_NAME,
    email: AUTHOR_EMAIL,
    link: siteURL,
  };

  const feed = new Feed({
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    id: siteURL,
    link: siteURL,
    language: 'en-US',
    image: `${siteURL}/viveklogo.jpg`,
    favicon: `${siteURL}/viveklogo.jpg`,
    copyright: `All rights reserved ${date.getFullYear()} ${AUTHOR_NAME}`,
    updated: date,
    generator: 'Feed for Node.js',
    feedLinks: {
      rss2: `${siteURL}/rss.xml`,
    },
    author,
  });

  posts.forEach((post: Post) => {
    const url = `${siteURL}/posts/${post.id}`;
    feed.addItem({
      title: post.title,
      id: url,
      link: url,
      description: post.excerpt,
      content: post.content,
      author: [author],
      date: new Date(post.date),
      category: post.tags && post.tags.length > 0
        ? post.tags.map(tag => ({ name: tag }))
        : undefined,
    });
  });

  fs.writeFileSync('./public/rss.xml', feed.rss2());
}
