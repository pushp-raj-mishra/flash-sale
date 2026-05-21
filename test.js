async function stressTest() {
  console.time("StressTest");
  const requests = [];

  for (let i = 0; i < 100000; i++) {
    requests.push(
      fetch("http://localhost:3000/buy-ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: i,
        }),
      }),
    );
  }

  const responses = await Promise.all(requests);

  console.log("Total Responses:", responses.length);
  console.timeEnd("StressTest");
}

stressTest();
