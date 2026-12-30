import { Controller } from "@nestjs/common";
import { AppService } from "./app.service";
import { MessagePattern } from "@nestjs/microservices";
import { CreatePaymentDto, VerifyPaymentDto } from "@nexus/shared";

@Controller()
export class AppController {
  constructor(private readonly paymentService: AppService) {}

  @MessagePattern("generateSignature")
  async generateSignature(data: CreatePaymentDto) {
    return this.paymentService.generateSignature(data);
  }

  @MessagePattern("verifyPayment")
  async verifyPayment(data: VerifyPaymentDto) {
    return this.paymentService.verifyPayment(data);
  }

  @MessagePattern("getPaymentHistory")
  getPaymentHistory(data: { organizationId: string }) {
    return this.paymentService.getPaymentHistory(data.organizationId);
  }

  @MessagePattern("payment.admin.list")
  platformPayments(data: { actorId: string }) {
    return this.paymentService.getPlatformPayments(data.actorId);
  }
}
