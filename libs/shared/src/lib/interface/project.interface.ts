

export enum Status {
  ACTIVE = "ACTIVE",
  ON_HOLD = "ON_HOLD",
  PLANNING = "PLANNING",
  COMPLETED = "COMPLETED",
}

export enum Priority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
}

interface ICreateProject{
    projectName:string
    description:string
    deadLine:string
    status:Status
    priority:Priority

    organization:{
       organizationName:string,
       organizationId:string
        
    }

}

interface IGetProjectById {
    projectId:string
}
interface IGetAllProjectByOrganization{
    organizationId:string

}

type TUpdateProject = Partial<Pick<ICreateProject,"projectName"|"deadLine"|"description"|"priority"|"status">>
interface IUpdateProject extends TUpdateProject{

    projectId:string
}

type IGetProjectMembers = IGetProjectById

export {ICreateProject,IGetProjectById,IGetAllProjectByOrganization,IGetProjectMembers,IUpdateProject}

