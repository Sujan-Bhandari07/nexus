import {
  BadGatewayException,
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import { success } from "@nexus/shared";
import { AuthGuard, IAuthReq } from "../guards/auth.guard";

@ApiTags("payment")
@ApiCookieAuth()
@UseGuards(AuthGuard)
@Controller("payment")
export class PaymentController {
  constructor(
    @Inject("PAYMENT_SERVICE") private readonly paymentClient: ClientProxy,
    @Inject("ORGANIZATION_SERVICE") private readonly organizationClient: ClientProxy,
    private readonly config: ConfigService,
  ) {}

  @Get("plans")
  getActivePlans() {
    return firstValueFrom(
      this.organizationClient.send("getActiveSubscriptionPlans", {}),
    );
  }

  @Get("subscription")
  getOrganizationSubscription(
    @Req() req: IAuthReq,
    @Query("organizationId") organizationId: string,
  ) {
    return firstValueFrom(
      this.organizationClient.send("getOrganizationSubscription", {
        organizationId,
        actorId: req.user,
      }),
    );
  }

  @Get("history")
  async getPaymentHistory(
    @Req() req: IAuthReq,
    @Query("organizationId") organizationId: string,
  ) {
    await firstValueFrom(
      this.organizationClient.send("getOrganizationSubscription", {
        organizationId,
        actorId: req.user,
      }),
    );
    return firstValueFrom(
      this.paymentClient.send("getPaymentHistory", { organizationId }),
    );
  }

  @Post("checkout")
  async createCheckout(
    @Req() req: IAuthReq,
    @Body() body: Record<string, unknown>,
  ) {
    const organizationId = this.requiredString(body.organizationId, "organizationId");
    const planId = this.requiredString(body.planId, "planId");
    const planResponse = await firstValueFrom(
      this.organizationClient.send("getSubscriptionCheckoutPlan", {
        organizationId,
        planId,
        actorId: req.user,
      }),
    );
    const amount = planResponse?.data?.plan?.priceAmount;
    if (typeof amount !== "string") {
      throw new BadGatewayException("The organization service returned an invalid plan price.");
    }

    const transactionUUID = this.requiredString(body.transactionUUID, "transactionUUID");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(transactionUUID)) {
      throw new BadRequestException("transactionUUID must be a valid UUID v4.");
    }
    const frontend = new URL(this.config.getOrThrow<string>("FRONTEND_URL").split(",")[0].trim());
    const returnUrl = (result: "success" | "failure") => {
      const url = new URL("/billing/return", frontend);
      url.searchParams.set("transactionUUID", transactionUUID);
      url.searchParams.set("result", result);
      return url.toString();
    };

    return firstValueFrom(
      this.paymentClient.send("generateSignature", {
        senderID: req.user,
        amount,
        transactionUUID,
        organizationId,
        planId,
        successUrl: returnUrl("success"),
        failureUrl: returnUrl("failure"),
      }),
    );
  }

  @Post("verify")
  async verifyPayment(
    @Req() req: IAuthReq,
    @Body() body: Record<string, unknown>,
  ) {
    const transactionUUID = this.requiredString(body.transactionUUID, "transactionUUID");
    const response = await firstValueFrom(
      this.paymentClient.send("verifyPayment", {
        transactionUUID,
        actorId: req.user,
      }),
    );
    const payment = response?.data?.payment;
    if (payment?.status !== "SUCCESS") return response;
    if (!payment.organizationId || !payment.planId) {
      throw new BadGatewayException("The verified payment is not linked to a subscription.");
    }

    const activated = await firstValueFrom(
      this.organizationClient.send("activateOrganizationSubscription", {
        organizationId: payment.organizationId,
        planId: payment.planId,
        transactionUUID: payment.transactionUUID,
        actorId: req.user,
      }),
    );
    return success("Payment verified and subscription activated.", {
      payment,
      subscription: activated.data,
    });
  }

  private requiredString(value: unknown, field: string): string {
    if (typeof value !== "string" || !value.trim()) {
      throw new BadRequestException(`${field} is required.`);
    }
    return value.trim();
  }
}
