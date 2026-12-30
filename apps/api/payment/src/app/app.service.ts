import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  ICreatePayment,
  IVerifyPayment,
  PStatus,
  success,
} from "@nexus/shared";
import * as cp from "crypto-js";
import { PrismaService } from "./prisma/prisma.service";
import { Inject } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";

@Injectable()
export class AppService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @Inject("AUTH_SERVICE") private readonly authClient: ClientProxy,
  ) {}

  async getPlatformPayments(actorId: string) {
    const profile = await firstValueFrom(this.authClient.send("getProfile", { id: actorId }));
    if (profile?.data?.platformRole !== "SUPER_ADMIN") throw new ForbiddenException("Super Admin access is required.");
    const [items, totals, count, successfulPayments] = await Promise.all([
      this.prisma.payment.findMany({ select: { id: true, senderId: true, amount: true, transactionUUID: true, organizationId: true, planId: true, status: true, createdAt: true, updatedAt: true }, orderBy: { createdAt: "desc" }, take: 100 }),
      this.prisma.payment.groupBy({ by: ["status"], _count: { _all: true } }),
      this.prisma.payment.count(),
      this.prisma.payment.findMany({ where: { status: PStatus.SUCCESS }, select: { amount: true, createdAt: true } }),
    ]);
    const revenue = successfulPayments.reduce((sum, payment) => sum + Number(payment.amount), 0);
    const now = new Date();
    const revenueTrend = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1);
      return { month: date.toISOString().slice(0, 7), amount: Number(successfulPayments.filter((payment) => payment.createdAt.getFullYear() === date.getFullYear() && payment.createdAt.getMonth() === date.getMonth()).reduce((sum, payment) => sum + Number(payment.amount), 0).toFixed(2)) };
    });
    return { items, count, revenue: Number(revenue.toFixed(2)), revenueTrend, byStatus: totals.map((item) => ({ status: item.status, count: item._count._all })) };
  }

  async generateSignature(data: ICreatePayment) {
    if (!data.senderID || !data.organizationId || !data.planId) {
      throw new BadRequestException("An authenticated user, organization, and plan are required.");
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.transactionUUID)) {
      throw new BadRequestException("A valid frontend-generated transaction UUID is required.");
    }
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(data.amount) || Number(data.amount) <= 0) {
      throw new BadRequestException("The selected plan has an invalid payment amount.");
    }

    const productCode = this.config.getOrThrow<string>("ESEWA_PRODUCT_CODE");
    const receiverID = this.config.getOrThrow<string>("ESEWA_RECEIVER_ID");
    const secret = this.config.getOrThrow<string>("ESEWA_SECRET");
    const paymentUrl = this.config.getOrThrow<string>("ESEWA_PAYMENT_URL");
    new URL(paymentUrl);

    const signedFieldNames = "total_amount,transaction_uuid,product_code";
    const hash = `total_amount=${data.amount},transaction_uuid=${data.transactionUUID},product_code=${productCode}`;
    const signature = cp.enc.Base64.stringify(cp.HmacSHA256(hash, secret));
    if (!signature) {
      throw new BadRequestException("Unable to create the eSewa payment signature.");
    }

    const existingPayment = await this.prisma.payment.findUnique({
      where: { transactionUUID: data.transactionUUID },
    });
    if (existingPayment) {
      throw new ConflictException("This transaction UUID has already been used for a payment attempt.");
    }

    const payment = await this.prisma.payment.create({
      data: {
        amount: data.amount,
        productCode,
        transactionUUID: data.transactionUUID,
        senderId: data.senderID,
        receiverID,
        organizationId: data.organizationId,
        planId: data.planId,
      },
    });

    return success("eSewa checkout prepared.", {
      paymentId: payment.id,
      transactionUUID: payment.transactionUUID,
      amount: payment.amount,
      productCode,
      paymentUrl,
      fields: {
        amount: payment.amount,
        tax_amount: "0",
        total_amount: payment.amount,
        transaction_uuid: payment.transactionUUID,
        product_code: productCode,
        product_service_charge: "0",
        product_delivery_charge: "0",
        success_url: data.successUrl,
        failure_url: data.failureUrl,
        signed_field_names: signedFieldNames,
        signature,
      },
    });
  }

  async verifyPayment(data: IVerifyPayment) {
    if (!data.transactionUUID || !data.actorId) {
      throw new BadRequestException("A transaction and authenticated user are required.");
    }
    const payment = await this.prisma.payment.findFirst({
      where: {
        transactionUUID: data.transactionUUID,
        senderId: data.actorId,
      },
    });
    if (!payment) {
      throw new NotFoundException("Payment was not found for the authenticated user.");
    }
    if (payment.status === PStatus.SUCCESS) {
      return success("Payment already verified.", { payment, provider: null });
    }
    if (payment.status === PStatus.FAILED) {
      throw new BadRequestException("This payment has already failed.");
    }

    const statusUrl = new URL(this.config.getOrThrow<string>("ESEWA_STATUS_URL"));
    statusUrl.search = new URLSearchParams({
      product_code: payment.productCode,
      total_amount: payment.amount,
      transaction_uuid: payment.transactionUUID,
    }).toString();
    const response = await fetch(statusUrl);
    if (!response.ok) {
      throw new BadGatewayException(
        `eSewa verification request failed (${response.status}).`,
      );
    }

    const result = (await response.json()) as {
      status?: string;
      [key: string]: unknown;
    };
    const status = result.status?.trim().toLowerCase();
    if (status === "complete") {
      const verifiedPayment = await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: PStatus.SUCCESS },
      });
      return success("Payment verified.", { payment: verifiedPayment, provider: result });
    }

    const terminalFailure = ["failed", "cancelled", "canceled", "not found", "not_found"];
    const failed = terminalFailure.includes(status ?? "");
    if (failed) {
      await this.prisma.payment.updateMany({
        where: { id: payment.id, status: PStatus.PENDING },
        data: { status: PStatus.FAILED },
      });
    }
    const refreshedPayment = failed
      ? await this.prisma.payment.findUnique({ where: { id: payment.id } })
      : payment;
    return success(failed ? "Payment failed." : "Payment is awaiting eSewa confirmation.", {
      payment: refreshedPayment,
      provider: result,
    });
  }

  async getPaymentHistory(organizationId: string) {
    if (!organizationId) {
      throw new BadRequestException("An organization is required.");
    }
    const payments = await this.prisma.payment.findMany({
      where: { organizationId },
      orderBy: { createdAt: "desc" },
    });
    return success("Organization payment history retrieved.", payments);
  }
}
