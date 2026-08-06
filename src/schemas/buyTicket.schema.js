import { z } from "zod";

export const buyTicket = {
  body: z.object({
    //have to remove userId once i add auth to prevent 'parameter-tampering'
    //auth middleware will supply userId in that case  req.user
    userId: z
      .number({
        required_error: "userId is required",
        invalid_type_error: "userId must be a number",
      })
      .int("userId must be an integer")
      .positive("userId must be positive"),

    eventId: z
      .number({
        required_error: "eventId is required",
        invalid_type_error: "eventId must be a number",
      })
      .int("eventId must be an integer")
      .positive("eventId must be positive"),

    quantity: z
      .number({
        required_error: "quantity is required",
        invalid_type_error: "quantity must be a number",
      })
      .int("quantity must be an integer")
      .min(1, "minimum quantity should be 1")
      .max(5, "maximum quantity must not exceed 5"),

    ticketTypeId: z.string().optional(),
  }),
};
