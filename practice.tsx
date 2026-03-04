/*
型
    よく使う型は
    ・number
    ・string
    ・boolean
    である

型推論
    let x: number = 3;
    または
    let x = 3;
    のように書く
    ここで,
    let x;
    のようにするとxの型はanyとなる

配列
    配列は次のように書く

    let scores: number[] = [80, 90, 70];
    または
    let scores: Array<number> = [80, 90, 70];

オブジェクト
    let user: { name: string; age: number } = {
    name: "Taro",
    age: 20
    };

のように書く

関数
    function greet(name: string): string {
        return "Hello " + name;
    }

*/