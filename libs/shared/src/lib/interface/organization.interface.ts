interface ICreateOrganization{
    organizationName:string
    organizationEmail:string
    description:string
    logo:string
    admin:string
    slogan:string
}
interface IGetOrganizationById{
    organizationId:string
}

interface ISuspendOrganizationById{
    organizationId:string,
    value:boolean
}
interface IDeleteOrganizationById{
    organizationId:string
}




export{ICreateOrganization,IGetOrganizationById,ISuspendOrganizationById,IDeleteOrganizationById}