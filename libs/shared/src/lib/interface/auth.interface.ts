

interface IGoogleLogin{
    firebaseToken:string
}
interface IManualLogin{

    email:string
    password:string
}
interface IManualSignUp{
    email:string
    password:string
    fullName:string
    
}
export {IGoogleLogin,IManualLogin,IManualSignUp}