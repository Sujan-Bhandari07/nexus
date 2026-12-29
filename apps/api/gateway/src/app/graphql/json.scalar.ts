import { CustomScalar, Scalar } from "@nestjs/graphql";
import {
  GraphQLError,
  Kind,
  ValueNode,
  valueFromASTUntyped,
} from "graphql";

@Scalar("JSON")
export class JsonScalar implements CustomScalar<unknown, unknown> {
  name = "JSON";
  description = "Arbitrary JSON data returned by existing Nexus service contracts.";

  serialize(value: unknown): unknown {
    return value;
  }

  parseValue(value: unknown): unknown {
    return value;
  }

  parseLiteral(ast: ValueNode): unknown {
    if (
      ast.kind === Kind.OBJECT ||
      ast.kind === Kind.LIST ||
      ast.kind === Kind.STRING ||
      ast.kind === Kind.INT ||
      ast.kind === Kind.FLOAT ||
      ast.kind === Kind.BOOLEAN ||
      ast.kind === Kind.NULL
    ) {
      return valueFromASTUntyped(ast);
    }
    throw new GraphQLError("JSON input must be a JSON value.");
  }
}
