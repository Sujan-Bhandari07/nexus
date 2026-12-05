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

interface IToggleSuspendOrganizationById{
    organizationId:string,
    value:boolean
}
interface IDeleteOrganizationById{
    organizationId:string
}


type TypeOrganizationUpdate = Partial<Pick<ICreateOrganization,"organizationName"|"slogan"|"description">>
type TypeOrganizationLogoUpdate=Pick<ICreateOrganization,"logo">
interface IOrganizationUpdate extends TypeOrganizationUpdate{
    organizationId:string
}
interface IOrganizationLogoUpdate extends TypeOrganizationLogoUpdate{
    organizationId:string
}
interface IUpdateAdmin {
    newAdminID:string,
    organizationID:string
}



export{ICreateOrganization,IGetOrganizationById,IToggleSuspendOrganizationById,IDeleteOrganizationById,IOrganizationUpdate,IOrganizationLogoUpdate,IUpdateAdmin}