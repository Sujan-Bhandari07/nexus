

export enum EStatus {
    PROGRESS="PROGRESS",
    REVIEWING="REVIEWING",
    DONE="DONE"
}


export enum EPriority{
    LOW="LOW",
    MEDIUM="MEDIUM",
    HIGH="HIGH"
}

export interface ICreateTask {

    taskTitle:string
    description:string
    dueDate:string
    projectId:string
    dependencies:string[]
    priority?:EPriority
    status?:EStatus
}

export interface IAssignTask{
    taskId:string
    membersId:string[]
}

export interface IUpdateTask{
    taskId:string
    taskTitle:string
    description:string
    dueDate:string
    priority:EPriority
  status :EStatus
}

export interface IDeleteTask{
    taskId:string
}

export interface IGetAllTaskByProjectId{
    projectId:string
}


export interface ICreateComment{
    taskId:string
    comment:string
    from:string
}


