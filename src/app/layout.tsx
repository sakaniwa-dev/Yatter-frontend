//このファイルはサーバー側だけで動くRSC("use client"なし)

//Next.jsの公式型定義から、ページ文のタイトルや説明文の型を読み込んでいる。
import type { Metadata } from "next";
//Next.jsに組み込まれているGoogleフォント機能からゴシック体を読み込んでいる。
import { Geist, Geist_Mono } from "next/font/google";
//Next.jsのサーバー専用機能。ブラウザから送られてきたCookieを読み込む機能。
import { cookies } from "next/headers";
//アプリ全体にログイン状態(userやlogin関数)を配る給水タンクのような役割を果たすコンポーネント。
import { AuthProvider } from "@/auth/AuthProvider";
//画面の一番上に表示されるヘッダーのコンポーネントを読み込んでいる。
import { HeaderNav } from "@/components/HeaderNav";
//Cookieの保存キー名と、Cookieの文字列からユーザー名を取り出す関数(用意されていたもの)を読み込む。
import {
  AUTH_COOKIE_KEY,
  parseUsernameCookieValue,
} from "@/lib/authCookie";
//アプリ全体に適用するCSS(TailwindCSSなど)を読み込んでいる。
import "./globals.css";

//下参照
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

//コードや数字、桁揃えしたい表示用の等幅フォント(Geist Mono)を設定し、
// CSS変数(--font-geist-mono)としてアプリ全体から参照できるように準備している(詳しくはCSS勉強する)。
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

//export const metadataはRSCでしか使えない。
//ブラウザのタブに表示されるタイトルや検索エンジン向けの説明文を定義して公開している。MetadataはNext.jsが公式に用意している型。
export const metadata: Metadata = {
  title: "Yatter",
  description: "簡易SNS Yatter",
};

//アプリの全ページに共通するレイアウトを定義して公開している。
//RSCであるからasyncをつけて直接awaitを使うことができる。
//引数の{ children }には現在アクセスされている各ページの中身(login/page.tsxやトップページのpage.tsx)などが入る。
export default async function RootLayout({
  children, //childrenの入り口。Next.jsが今のURLのページをここに自動で渡してくれる。
  //Readonly<...>: 中のプロパティ(ここでは{children}を書き換え禁止にするTSの型)
  //{ children: React.ReactNode }: childrenというキーを持ち、その中身がReactで描画できる要素全般(React.ReactNode)であるオブジェクト型。
  //言い換えると、画面の中身であるchildrenを受け取りつつ、関数内でうっかり書き換えてしまわないように保護するための型指定。これがTSの強み。
}: Readonly<{
  children: React.ReactNode; //childrenの型定義
}>) {
  //サーバー側でリクエストに含まれるCookieの保管庫を取得する。
  //ここでawaitを書き忘れるとcookieStoreの中身がPromise(引換券みたいなもの)のままになってしまい、次の行の.get()がエラーになる。
  const cookieStore = await cookies();
  //Cookieの中から認証用のキー(AUTH_COOKIE_KEY)を探し、その値(.value)を取り出してユーザー名に変換する。
  //?.(オプショナルチェーン)は、Cookieが存在しない、つまり未ログインのときにエラー(TypeError)にならず、undefinedを返す安全装置。
  const initialUsername = parseUsernameCookieValue(
    cookieStore.get(AUTH_COOKIE_KEY)?.value
  );

  //全ての土台となるHTMLのルートタグ。日本語であることを表している。
  return (
    <html lang="ja">
      {/* 画面全体のボディ部分。上で準備した2つのフォント変数と、背景色や最小の高さなどを当てている(詳しくはCSS勉強)。 */}
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-gray-50 font-sans text-gray-900 antialiased`}
      >
        {/* ここでAuthProviderコンポーネント(給水タンクのような、内側の画面にuserやlogin/logout関数を供給する箱)を設置し、
        サーバー側で読み取った初期ユーザー名(initialUsername)を渡している。このタグで囲まれた内側にあるHeaderNavやchildrenなら
        どこからでもuseAuth()(給水タンクに対する蛇口のような役割)でログイン情報を引き出せる */}
        <AuthProvider initialUsername={initialUsername}>
          {/* 全ページ共通のヘッダーナビゲーション(どのページに移動しても常に固定表示) */}
          <HeaderNav />
          {/* ここにURLに応じた各ページのコンポーネント(トップページやログインページ)が差し込まれる */}
          {children} {/* 45行目で受け取ったchildrenをここ(ヘッダーのすぐ下)にレンダリングする */}
        </AuthProvider>
      </body>
    </html>
  );
}



//childrenについて
//layout.tsxにおけるchildrenは、現在ユーザーがアクセスしているURLのページ本体(page.tsxの中身)が丸ごと差し込まれるスロットのようなもの。
//Next.jsではsrc/app/layout.tsxが全ページ共通のフレームになり、アクセスされたURLに応じてchildrenの中身だけが入れ替わる。
//この仕組みによって、ページ遷移した際も<HeaderNav />や<AuthProvider>がリセットされず、真ん中のchildrenだけが切り替わる。