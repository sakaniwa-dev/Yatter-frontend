//TimelineFeed(投稿一覧のStateを持っている側)はPostYweetForm(入力欄や送信ボタンを持ち、新規投稿を親に知らせる側)の親コンポーネント

"use client";

//フックとコンポーネントの違いについて
//フック: 状態(state)やロジックを使い回す。返すものはデータや関数で、関数として呼ぶ(useState, useAuth, useEffect etc.)
//コンポーネント: UIを作る。返すものはjsxで、タグとして書く(Button, PostYweetForm etc.)
import { useState } from "react";
import { YweetCard } from "@/components/YweetCard";
import type { Yweet } from "@/types/yweet";
import { useAuth } from "@/auth/AuthProvider";
import { PostYweetForm } from "@/components/PostYweetForm";
import { ConfirmDialog } from "@/components/ConfirmDialog";

//Reactのコンポーネントが受け取る引数(Props)は必ず1つのオブジェクトでなければならない
//そのため、コンポーネントのPropsの型定義はいつも一番外側が{ ... }になる。

//TimelineFeedPropsは配列ではなく、initialYweetsという、中身がYweet型の配列であるキーを持つオブジェクトの型。
type TimelineFeedProps = {
  initialYweets: Yweet[];
};

//TimelineFeedという関数を他のファイルで使えるようにしている。
//TimelineFeedProps型のオブジェクトからinitialYweetsを取り出している。
//親コンポーネントが<TimelineFeed initialYweets={...}/>をレンダリングしようとした際に呼び出されるコンポーネント関数。
export function TimelineFeed({ initialYweets }: TimelineFeedProps) {

  //認証システムのモジュールAuthProvider(userやlogin状態を配る給水タンクのようなもの)から現在ログイン中のuser情報のみを分割代入で取り出す。
  //本来ならば2行必要で以下の通りとなる。
  //const auth = useAuth(); 
  //const user = auth.user;
  const { user, getAuthenticationHeader } = useAuth();

  //user(オブジェクトまたはnull)を純粋な真偽値に変換して、ログイン中かどうかのフラグを作る。
  //!!(否定演算子2回)で真偽値に変換しつつ反転、その後もう一度反転して元に戻している。JS/TSではよく使われる。
  //isLoggedInがtrueのときだけ投稿フォームを表示する仕様にできる。
  const isLoggedIn = !!user;  

  //useStateフックでyweetsを定義し、その初期値はYweetの配列型であるinitialYweets。setYweetsはyweetsを変更するためだけの関数で、
  //useStateが裏ですでに作って返してくれているため、後からconst setYweetsで定義する必要はなく、そのままsetYweets([newYweet, ...yweets])のように呼び出して使える。
  const [yweets, setYweets] = useState<Yweet[]>(initialYweets);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [isDone, setIsDone] = useState(false);

  const isOpen = deletingId !== null;

  //子コンポーネント(PostYweetForm)で新規投稿のAPI送信が成功した際に呼び出される関数。
  //一覧のStateはTimelineFeedが持っていて、投稿の成功を知るのはPostYweetForm。
  //引数created(この名前は自由に設定できる)にはサーバーから返ってきた、新規投稿1件分(Yweet型)が入る。
  function handlePosted(created: Yweet) {
    //useStateで作った更新専用関数のsetYweetsを呼び出し、タイムラインの一覧を更新して再レンダリングする。
    //(prev) => : Reactが直前までの最新の配列を自動でprevに入れて渡してくれる書き方(関数型アップデート)。
    //[created, ...prev]: 引数で得たcreatedを先頭に配置し、prevをその後に展開した新しい配列。
    setYweets((prev) => [created, ...prev]);
  }

  function handleDeleteClick(id: number) {
    setIsDone(false);
    setDeletingId(id);
  }

  function handleCancel() {
    setDeletingId(null);
    setIsDone(false);
  }

  async function handleConfirm() {
    if (deletingId === null) return;
    const authentication = getAuthenticationHeader();
    if (!authentication) {
      setDeletingId(null);
      return;
    }

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/v1/yweets/${deletingId}`,
        {
          method: "DELETE",
          headers: {
            Authentication: authentication,
          },
        }
      );

      if (!res.ok) {
        throw new Error("削除に失敗しました");
      }

      setYweets((prev) => prev.filter((yweet) => yweet.id !== deletingId));
      setIsDone(true);
    } catch {
      setDeletingId(null);
      setIsDone(false);
    }
  }

  return (
    <>
      {/* ログイン中だけ、一覧の上に投稿フォームを表示する仕様。
      jsxの{}の中ではif文が使えないためここでは論理演算子を用いる。
      仮にfalseのときだけ実行させたいなら!&&という構文はないため、!isLoggedIn && のように表記する。 */}
      {isLoggedIn && <PostYweetForm
       //親であるTimelineFeedが持つhandlePosted関数をonPostedという名前のPropsとして子コンポーネントに渡している。
       //子コンポーネント側でAPIへの投稿送信が成功した際にこの関数を呼び出してもらうことで親側のsetYweetsが動いて、
       //タイムラインの一番上に新しい投稿がリアルタイムで追加される(親と子の連携、子から親へのコールバック関数)。
       //1. 親が子に連絡用の関数(<PostYweetForm onPosted={handlePosted}/>)を渡す。
       //2. 子(PostYweetForm)がAPIへの送信成功で新しいデータ(created)が手に入った瞬間に、
       //   子側でonPosted(created)を呼び出す。
       //3. 呼ばれたhandlePostedの中で親のsetYweetsが実行されるため、画面が即座に再レンダリングされる。
       onPosted={handlePosted} />} 

      {/* 三項演算子で投稿が0件かどうかの判定を行う。jsxの{}内であるからもちろんifは使えない。 */}
      {yweets.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-gray-500">
          まだ Yweet がありません
        </p>
      ) : (
        //yweets配列の中身を1つずつ順番に取り出し、ここでは<YweetCard>というコンポーネントに変換して並べる。
        //ここでも活躍するmapメソッド。
        yweets.map((yweet) => {
          const isOwn = user?.username === yweet.user.username;

          return (
            <YweetCard
              //Reactが配列の各要素を区別して効率よく再レンダリングするために必須の特別なProps。
              //mapで要素を並べる際には、各データ固有の重複しないID(yweet.id)を必ず指定する。
              key={yweet.id}
              //投稿データ(Yweet)の中のuserオブジェクトからユーザー名を取り出してPropsとして渡す。
              username={yweet.user.username}
              //投稿の本文をPropsとして渡す。
              content={yweet.content}
              //投稿のアバター画像のURLをPropsとして渡す。
              avatarUrl={yweet.user.avatar}
              onDelete={isOwn ? () => handleDeleteClick(yweet.id) : undefined}
            />
          );
        })
      )}

      <ConfirmDialog
        isOpen={isOpen}
        message={isDone ? "削除しました" : "この Yweet を削除しますか？"}
        showConfirm={!isDone}
        cancelLabel={isDone ? "閉じる" : "キャンセル"}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </>
  );
}