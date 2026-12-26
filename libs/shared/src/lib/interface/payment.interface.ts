export enum PStatus{
    PENDING="PENDING",
    FAILED="FAILED",
    SUCCESS="SUCCESS"

}

export interface ICreatePayment{
    senderID:string
    receiverID:string
    amount:string
    status?:PStatus
    transactionUUID:string
    productCode:string

}

 type TVerifyPayment=Pick<ICreatePayment,"productCode"|"amount"|"transactionUUID">

export interface IVerifyPayment extends TVerifyPayment{
    transactionId:string
}