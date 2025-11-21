import NewsClient from "./client";

export const metadata = { title: 'News – MTUN', description: 'Latest updates from MTUN and member universities.' };

export default function NewsPage(){
  return <NewsClient />;
}
