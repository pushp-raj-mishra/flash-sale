import Fastify from "fastify";

const app = Fastify();

app.post("/buy-ticket", async (request, reply) => {
  const userId = request.body.userId;

  return {
    success: true,
    message: "Ticket Secured",
    userId,
  };
});

try {
  await app.listen({ port: 3000 });
  console.log("Server running on port 3000");
} catch (err) {
  console.log(err);
  process.exit(1);
}
