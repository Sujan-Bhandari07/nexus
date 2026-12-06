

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

interface IGetProfile{
    id:string
}

interface IUpdateProfile{
    id:string
    fullName?:string
    password?:string
    profilePic?:string
}
interface IGetMembers{
    membersIds:string[]
}
export {IGoogleLogin,IManualLogin,IManualSignUp,IGetProfile,IUpdateProfile,IGetMembers}