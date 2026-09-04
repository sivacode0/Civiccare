async function testUpload() {
  console.log("0. Logging in");
  const loginRes = await fetch("http://localhost:3001/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "user@civic.com", password: "password123" })
  });
  
  if (!loginRes.ok) {
    console.log("Login failed");
    return;
  }
  
  const token = (await loginRes.json()).token;

  console.log("\n1. Uploading dummy photo to /complaints/upload-image");
  const formData = new FormData();
  formData.append("complaintImage", new Blob(["fake image bytes"], { type: "image/jpeg" }), "testphoto.jpg");

  const uploadRes = await fetch("http://localhost:3001/complaints/upload-image", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`
    },
    body: formData
  });

  console.log("HTTP status:", uploadRes.status);
  const data = await uploadRes.json();
  const imageUrl = data.image_url;
  console.log("API photo URL:", imageUrl);

  console.log("\n2. Getting full LAN URL for the image");
  const finalUrl = `http://localhost:3001${imageUrl}`;
  console.log("Final constructed image URL:", finalUrl);

  console.log("\n3. Requesting that exact image URL");
  const imgRes = await fetch(finalUrl);
  console.log("HTTP status:", imgRes.status);
  if (imgRes.ok) {
    const text = await imgRes.text();
    console.log("Valid image content length:", text.length);
    if (text === "fake image bytes") {
        console.log("Image content matches exactly!");
    } else {
        console.log("Content mismatch.");
    }
  } else {
    console.log("Failed to fetch image");
  }
}

testUpload();
