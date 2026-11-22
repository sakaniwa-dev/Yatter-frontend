// src/app/page.tsx
import { YweetCard } from "@/components/YweetCard";

type Yweet = {
  id: number;
  content: string;
  user: {
    username: string;
    avatar: string;
  };
};

type TimelineResponse = Yweet[];

const url = process.env.NEXT_PUBLIC_API_BASE_URL;

export default async function Home() {
  //データを取ってきてjsonに変換
  const data = await fetch(url + "/v1/timelines/public");
  const yweets = (await data.json()) as TimelineResponse;

  //画面に並べて表示
  return (
    <>
      {yweets.map((yweet) => (
        <YweetCard
          key={yweet.id}
          username={yweet.user.username}
          content={yweet.content}
          avatarUrl={yweet.user.avatar}
          />
      ))}
    </>
  )
}