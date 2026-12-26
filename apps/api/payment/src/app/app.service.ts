import {
  BadGatewayException,
  BadRequestException,
  Injectable,
} from "@nestjs/common";
import { PrismaService } from "./prisma/prisma.service";
import {
  ICreatePayment,
  IVerifyPayment,
  PStatus,
  success,
} from "@nexus/shared";
import * as cp from "crypto-js";

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  async generateSignature(data: ICreatePayment) {
    const { amount, productCode, transactionUUID, senderID, receiverID } = data;
    const hash = `total_amount=${amount},transaction_uuid=${transactionUUID},product_code=${productCode}`;
    const sign = cp.HmacSHA256(hash, process.env.ESEWA_SECRET);
    const signature = cp.enc.Base64.stringify(sign);
    if (!signature) {
      throw new BadRequestException("Couldnot create signature");
    }

    await this.prisma.payment.create({
      data: {
        amount,
        productCode,
        transactionUUID,
        senderId: senderID,
        receiverID,
      },
    });

    return success("signature created", signature);
  }

  async verifyPayment(data: IVerifyPayment) {
    const { amount, transactionUUID, productCode, transactionId } = data;
    const query = new URLSearchParams({
      product_code: productCode,
      total_amount: String(amount),
      transaction_uuid: transactionUUID,
    });
    const response = await fetch(
      `https://rc.esewa.com.np/api/epay/transaction/status/?${query}`,
    );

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
      await this.prisma.payment.update({
        where: {
          id: transactionId,
        },
        data: {
          status: PStatus.SUCCESS,
        },
      });

      return success("Verified", result);
    } else {
      await this.prisma.payment.update({
        where: {
          id: transactionId,
        },
        data: {
          status: PStatus.FAILED,
        },
      });

      throw new BadRequestException(
        `Payment is not complete (eSewa status: ${result.status ?? "unknown"}).`,
      );
    }
  }
}
