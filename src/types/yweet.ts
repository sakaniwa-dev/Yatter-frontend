//page.tsxとClient Componentの療法でYweet型を使うためここに型を切り出す

export type Yweet = {
    id: number;
    content: string;
    user: {
        username: string;
        avatar: string;
    };
};