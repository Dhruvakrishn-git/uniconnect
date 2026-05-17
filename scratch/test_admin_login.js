async function testAdminLogin() {
    try {
        console.log("Testing Admin Login...");
        const res = await fetch('http://localhost:5000/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'admin@uniconnect.com',
                password: 'dhruva123'
            })
        });
        
        console.log("Response status:", res.status);
        const data = await res.json();
        console.log("Response data:", data);
        
        if (data.token && data.message === "Login successful") {
            console.log("✅ Admin Login SUCCESSFUL");
        } else {
            console.log("❌ Admin Login FAILED: Unexpected response");
        }
    } catch (err) {
        console.error("❌ Admin Login ERROR:", err.message);
    }
}

testAdminLogin();
