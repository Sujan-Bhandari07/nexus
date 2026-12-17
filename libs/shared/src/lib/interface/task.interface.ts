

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
    dependencies:string[]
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