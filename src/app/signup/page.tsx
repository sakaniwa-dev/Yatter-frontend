// src/app/signup/page.tsx

//動きの部分はユーザー側で組み立てる
//ただし動き以外の部分はサーバー側で完成させる(Next.js)
//素のReactの場合は空っぽのHTMLのみが送られてくる
"use client";

//外部ライブラリ(インストールしたReactやNext.js本体の機能)から持ってきたコンポーネントやフック・クラス。
//useStateやuseRouter、useAuthはフック(Reactの機能を呼び出す関数)であり、ApiErrorはクラス。
import React, { useState } from "react";
import { useRouter } from "next/navigation";
//プロジェクト内の別ファイルから持ってきたコンポーネント
//@/はNext.jsでよく使われるショートカット。多くの場合はsrc/フォルダを指す。階層が深くなっても良いから基本はこの型。
import { useAuth, ApiError } from "@/auth/AuthProvider";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
//他のファイルからimportできているのは元のファイルでexport宣言がなされているから。

// 画面遷移用のLinkコンポーネント（リロードせずに /login や /signup へ移動するために使う）
import Link from "next/link";


//ページを増やしたいときはapp/の中にURLにしたい名前のフォルダを作り、
// その中にpage.tsxを作り、export default function Page() {...} を書けば良い。

//export: この関数をファイルの外から使える様に公開する。
//default: このファイルのメインの公開物に使う。1つのファイルにつき1回のみ。
//function Page(): 画面の見た目(HTML構造)を返すReactコンポーネントの関数。
export default function Page() {

    //認証システムのコンポーネントであるAuthProviderからlogin機能だけ分割代入
    //本来は、const { login: login } = useAuth() と書くが、
    //JSには「取り出す元の名前」と「新しく作る定数の名前」が一致する場合、1つに省略して書いて良い。
    //関数からlogin機能だけ取り出してsignInという定数に代入したいなら { login: signIn }となる。
    const { login } = useAuth();
    //こちらはuseRouter()の実行結果を丸ごとrouterという定数に入れている
    const router = useRouter();

    //再レンダリングを可能にするState。画面と連動する記憶装置的なもの
    // useState("")を呼び出すとReactが2つの要素が入った配列を返してくれる

    // ""は初期値。usernameは現在の値(これを直接書き換えることは禁止、そのためconst)。
    // setUsernameはusernameを更新するための専用関数。
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState(""); //パスワード
    const [error, setError] = useState(""); //エラーメッセージ
    //Stateに送信中フラグを追加する。
    const [isSubmitting, setIsSubmitting] = useState(false); //trueで送信中


    //ここから先はフォーム送信された瞬間に実行する処理
    //JSでは通信が終わるのを待ってから次の行に進むためにawaitが用意されている
    //→必ず関数の引数のすぐ直前にasyncを置く
    //eは変数名で、その直後に書いてあるイベントが起きた時に自動で関数の引数としてそれを渡してくれる
    //: React.Form~はTSのイベント型であることを示している。<HTML~>はDOM要素の型を表している。
    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        //ブラウザ標準の勝手な動き(ページ全体の再読み込み)を防ぐために100％書くおまじない
        //HTMLの<form>タグには、送信ボタンを押したら画面全体を真っ白にしてリロードする標準機能が備わっている。
        e.preventDefault();
        //新しい送信を始める前にエラー表示をこれでリセット
        setError(""); 

        //記入漏れがあるかも
        if (!username || !password) {
            setError("ユーザー名とパスワードを入力してください");
            //入力欄が空っぽのままで処理が下へ進むと空データのままサーバーへ無駄な通信を送ることになる。
            //今回だと無意味な await login("", "")を送るのを防ぎたい。
            //何もreturnの後ろに書かないと関数をここで終了するという意味になる。
            return;
        }

        setIsSubmitting(true);
        
        //try...catch構文: JS/TSにおける、エラーが起きるかもしれない処理に安全ネットを張る仕組み
        //例としては今回の様なサーバーとの通信するようなケースがある。
        //try...catch...finally構文: finallyはエラーの有無に関わらず最後に必ず実行される。
        try {
            //ユーザー登録用のAPIを呼び出す
            //fetchは指定したURLに対してHTTP通信を送る関数
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL ?? ""}/v1/users`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                //入力されたusernameとpasswordをJSON文字列にして送る
                body: JSON.stringify({ username, password }),
            });

            // レスポンスが200番台(201 Created など)以外ならエラーとしてcatchに飛ばす
            if (!res.ok) {
                throw new ApiError(res.status, "登録に失敗しました");
            }

            // 登録APIはトークンを返さないため、続けてlogin()を呼んでログイン状態にする
            await login(username, password);

            // ログインできたらトップページへ遷移
            router.push("/");

        } catch(err) {
            if (err instanceof ApiError) {
                if (err.status === 409) {
                    // 409 Conflict: すでに同じユーザー名が存在するときによく返るコード
                    setError(`そのユーザー名はすでに使われています。(エラーコード: ${err.status})`);
                } else if (err.status === 400) {
                    // 400 Bad Request: 入力ルール違反など
                    setError(`入力内容を確認してください。(エラーコード: ${err.status})`);
                } else if (err.status >= 500) {
                    setError(`サーバー側でエラーが発生しました。時間をおいてお試しください。(エラーコード: ${err.status})`);
                } else {
                    setError(`新規登録に失敗しました。(エラーコード: ${err.status})`);
                }
            } else {
                setError("通信エラーが発生しました。ネットワーク接続を確認してください。");
            }

            console.error(err);
        } finally {
            setIsSubmitting(false);
        }

    };

    return (
        //普通のHTMLでは<div class="...">と書くが、JSX(React)では必ずclassNameと書く。
        //jsxではHTMLライクなJSを書くことができる。
        //<div>と<h1>は画面の構造を作るjsx(HTML)であるのに対し、className="..."はTailwindCSSを使ってCSSを一気に当てている。
        <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-sm flex-col justify-center px-4">
            <h1 className="mb-6 text-center text-2xl font-bold text-gray-900">新規登録</h1>

            {/* エラーがあるときは赤文字で表示したい。
            jsxはあくまで画面の見た目を書く場所だからif文ではなく論理演算子を用いる。
            &&の左側が真であれば&&の右側を実行する。 */}
            {error && <p className="mb-4 text-red-600">{error}</p>}

            {/*form全体をまとめる親タグ。見た目の配置を指定し、onSubmitというスイッチにhandleSubmitという関数をセットしている。
            jsxの中に書く{}は、ここはHTMLの文字列ではなくJSの変数や関数をそのまま埋め込む場であるということを示している。
            ここにonSubmit={handleSubmit()}と書いてはいけない。画面が表示された瞬間に勝手に1回実行されてしまう。*/}
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                {/* こちらもTailwindCSSを使ってCSSをラベルタグに対して一気に当てている。 */}
                <label className="flex flex-col gap-1 text-sm text-gray-700">
                    ユーザー名
                    {/* Inputコンポーネント(自作)をここに配置する */}
                    <Input
                        //<input type="text">や<input type="password">で文字入力欄などが出てくるのはHTMLの標準ルール
                        //jsxはHTMLのルールをそのまま借りているため、以下の様な記述が可能
                        //入力欄のモードを1行の通常テキストに指定する(HTML標準)。
                        type="text"
                        //フォーム要素に""username"という識別名をつける。画面上の見た目は変わらないが、
                        //ブラウザの自動入力システムがここはID欄だと認識する助けになる(HTML標準)。
                        //昔ながらの拡張機能はこちらで判断するため保険で書いておく。
                        name="username"
                        //入力欄が空のときだけ表示するガイド文を指定する(HTML標準)。
                        //未入力時は薄いグレーで代入した文字列が表示され、1文字でも打つと消える。
                        placeholder="ユーザー名を入力"
                        //ブラウザのパスワードマネージャに保存済みのユーザー名候補を出していい場所と伝える(HTML標準)。
                        //こっちにはモダンな拡張機能が反応する。
                        autoComplete="username"
                        //入力欄の中に今現在表示する文字(中身そのもの)を指定する(HTML標準の箱にReactのStateを入れている)。
                        //ここでState(username)と紐づけることで、画面の見た目とデータの状態を常に100％一致させる。
                        //これがないとプログラム側からsetUsername("")でリセットしても画面の文字が消えなくなる。
                        value={username}
                        //onChangeは入力欄の中身に何か変化が起きた瞬間に発動するReactのイベントハンドラ(React標準HTML由来)
                        //e.target.valueで今打たれた最新の文字列を取り出し、setUsernameでStateを書き換える。
                        //この更新によって上のvalue={username}も再レンダリングされ、画面に文字が反映される。
                        onChange={(e) => setUsername(e.target.value)}
                    />
                </label>
                {/* こちらもTailwindCSSを使ってCSSをラベルタグに対して一気に当てている */}
                <label className="flex flex-col gap-1 text-sm text-gray-700">
                    パスワード
                    <Input
                        //入力欄のモードをパスワード専用に指定する(HTML標準)。
                        //キーボードで打った文字が「・・・」のように黒丸で隠される。
                        type="password"
                        //フォーム要素に"password"という認識名をつける。画面上の見た目は変わらないが、
                        //ブラウザの自動入力システムがここはパスワード欄だと認識する助けになる(HTML標準)。
                        //昔ながらの拡張機能はこちらで判断するため保険で書いておく。
                        name="password"
                        //入力欄が空の時だけ表示するガイド文を指定する(HTML標準)。
                        //未入力時は薄いグレーで代入した文字列が表示され、1文字でも打つと消える。
                        placeholder="パスワードを入力"
                        //ブラウザのパスワードマネージャにここは新規作成ではなく、現在登録済みのパスワードを入力する場所と伝える(HTML標準)。
                        //これにより保存済みのパスワード候補を自動入力してくれたり、新規作成用の強力なパスワード自動生成ポップアップが出ない様に制御可能。
                        autoComplete="new-password"
                        //入力欄の中に今現在表示する文字(中身そのもの)を指定する(HTML標準の箱にReactのStateを入れている)。
                        //ここでState(password)と紐づけることで、画面の見た目とデータの状態を常に100％一致させる。
                        //これがないとプログラム側からsetPassword("")でリセットしても画面の文字が消えなくなる。
                        value={password}
                        //キーボードで1文字打つ(または消す)たびに発動するイベント(React独自)。
                        //e.target.valueで今打たれた最新の文字列を取り出し、setPasswordでStateを置き換える。
                        //この更新によって上のvalue={password}も再レンダリングされ、画面の黒丸(・・・)の数がリアルタイムに増減する。
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </label> 
                <Button
                    // Buttonコンポーネント(自作)から持ってきたButton関数(あらかじめHTML標準の<button>タグにTailwindCSSを当てて作られた部品)。 
                    //これによりクリックした瞬間に親の<form>にあるonSubmit={handleSubmit}が発動する。
                    type="submit"
                    //ボタンの横幅を親要素(form)の100％いっぱいに広げる(TailwindCSS)。
                    //これがないと「ログイン」の文字幅だけの小さなボタンになってしまう。
                    //w-fullをつけることで上の入力欄と横幅が綺麗に揃い、スマホでもタップしやすくなる。
                    className="w-full"
                    //送信中(isSubmittingがtrue)の間はボタンを無効化し、連打を防ぐ(Button.tsxの...propsに渡される)。
                    //disabled属性(HTML標準)は操作を無効化する(ブラウザによっては自動的にグレーアウトされる)ための論理属性。
                    disabled={isSubmitting}
                >
                    {/* 三項演算子 */}
                    {isSubmitting ? "登録中..." : "新規登録"}
                </Button>
            </form>
            {/* ログイン画面へ戻るためのリンク */}
            <p className="mt-4 text-center text-sm text-gray-600">
                アカウントがある場合は{" "}
                <Link href="/login" className="text-blue-500 hover:underline">
                    ログイン
                </Link>
            </p>
        </div>
    );
}