//Reactの公式型定義書(@types/react)からHTML標準の<button>タグが持つ属性の型定義(typeやdisabled, onClick)だけを読み込む。
//import type と書くことで実行時のJSには含まれず、型チェック専用として扱われる。
import type { ButtonHTMLAttributes } from "react";

//HTML標準の<button>要素(HTMLButtonElement)が受け取れる全ての設定(Props)をButtonPropsという独自の型名として定義している。
//これにより、自作の<Button>要素を使う側でもtype="submit"やdisabled={true}などの標準属性がそのまま使える様になる。
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

//外部から呼び出せるButtonコンポーネント(自作)を定義して公開している。
//引数(Props)を分割代入で3つに分けている。
//className = "": 呼び出し側から追加のデザイン指定が渡されなかったときの初期値を設定(今回は空)
//children: <Button>ログイン</Button>のようにタグの間に挟まれた文字や要素を受け取る特別なProps
//...props: それ以外の残り全ての設定(type="submit"やonClick, disabledなど)をまとめて1つの箱(props)に集める(残余引数/残余プロパティという考え方)
export function Button({ className = "", children, ...props }: ButtonProps) {
  return (
    //ここで最終的にブラウザが理解できる本物のHTML標準の<button>タグを返す
    <button
    //デフォルトのボタン種別をただのボタン(type="button")に設定している(HTML標準)。
    //※HTMLの<button>は何も書かないと勝手にsubmit(送信)扱いになる。意図しないフォーム送信を防ぐための安全策。
      type="button"
      //ボタンの基本デザイン(角丸、背景色、白文字、ホバー時の色変化、無効化時の半透明など)に、テンプレートリテラル(`${className}`)を
      //使って呼び出し側から渡された追加クラス(例としてはpage.tsxに記述されているw-fullなど)を後ろに連結している。
      className={`rounded-full bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      //上で集めた残りの設定(props(残余引数))を、スプレッド構文で本物の<button>タグにまるごと展開して流し込む(詳しくは後述)
      //※ここが上のtype="button"より後ろに書かれているため、呼び出し側からtype="submit"が渡された場合は上書きされてsubmitになる。    
      {...props}

      //page.tsxには <Button type="submit" className="w-full">ログイン</Button> と記載があるのでこれを例に説明する。
      //このとき、page.tsxからButton関数に渡されている設定は(1.type="submit" 2.className="w-full" 3.children="ログイン")
      //の3通り。これをButton.tsx側の引数{className = "", children, ...props}で受け取ると以下のように振り分けられる。
      //classNameには"w-full"が入る
      //childrenには"ログイン"が入る
      //props(残りの箱)には{type: "submit"}が入る
      //つまり今回のログイン画面では...propsの中身はtype="submit"ということになる
    >
      {/* 呼び出し側から渡された中身(例: "ログイン"という文字)をボタンの真ん中にレンダリングする。 */}
      {children}
    </button>
  );
}


//JS/TS、Reactにおける...props(残余引数/残余プロパティ)は、不定数の引数やオブジェクトの残りのプロパティをまとめて受け取る構文。
//特にReactのコンポーネントでは分割代入での残置プロパティを利用する際によく使われる。
//具体的には、特定のプロパティを取り出した残りを新しいオブジェクトとしてまとめ、子要素やHTML属性をまとめて渡す際によく使われる。