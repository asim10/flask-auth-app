document.addEventListener('DOMContentLoaded', () => {
    const passwordInput = document.getElementById('password');
    const eidInput = document.getElementById('eid');
    const usernameInput = document.getElementsByName('username')[0];
    const submitBtn = document.getElementById('submitBtn');

    const requirements = {
        length: (val) => val.length >= 14,
        upper: (val) => /[A-Z]/.test(val),
        lower: (val) => /[a-z]/.test(val),
        number: (val) => /[0-9]/.test(val),
        special: (val) => /[@$!%*?&]/.test(val)
    };

    // --- 1. Username Check ---
    usernameInput.addEventListener('input', async () => {
        const username = usernameInput.value.trim();
        const errorEl = document.getElementById('user-error'); // Ensure this ID exists in HTML
        
        if (!username) {
            if (errorEl) errorEl.textContent = "";
            validateForm();
            return;
        }

        const response = await fetch('/check-unique', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({field: 'username', value: username})
        });
        const data = await response.json();
        
        if (errorEl) {
            errorEl.textContent = data.exists ? "⚠️ Username taken" : "";
        }
        usernameInput.style.borderColor = data.exists ? '#ef4444' : '#d1d5db';
        validateForm();
    });

    // --- 2. EID Check ---
    eidInput.addEventListener('input', async () => {
        const eid = eidInput.value.trim();
        const errorEl = document.getElementById('eid-error');
        
        if (!eid) {
            errorEl.textContent = "";
            validateForm();
            return;
        }

        const response = await fetch('/check-unique', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({field: 'eid', value: eid})
        });
        const data = await response.json();
        
        errorEl.textContent = data.exists ? "⚠️ EID already taken" : "";
        eidInput.style.borderColor = data.exists ? '#ef4444' : '#d1d5db';
        validateForm(); 
    });

    // --- 3. Password Check ---
    passwordInput.addEventListener('input', () => {
        validateForm();
    });

    // --- 4. Unified Validation Logic ---
    function validateForm() {
        const val = passwordInput.value;
        let passValid = true;

        // Password requirements
        for (const [key, test] of Object.entries(requirements)) {
            const el = document.getElementById(`req-${key}`);
            const isValid = test(val);
            if (el) el.style.color = isValid ? '#22c55e' : '#ef4444'; 
            if (!isValid) passValid = false;
        }

        // Check for error messages on the screen
        const eidError = document.getElementById('eid-error').textContent;
        const userErrorEl = document.getElementById('user-error');
        const userError = userErrorEl ? userErrorEl.textContent : "";

        const isEidOk = (eidInput.value.trim() !== "" && eidError === "");
        const isUserOk = (usernameInput.value.trim() !== "" && userError === "");

        // Check if all required fields are filled
        const inputs = document.querySelectorAll('input[required]');
        const allFilled = Array.from(inputs).every(input => input.value.trim() !== "");

        console.log(`Live Check -> User: ${isUserOk}, EID: ${isEidOk}, Pass: ${passValid}, Fields: ${allFilled}`);

        // Button is ONLY enabled if everything is perfectly valid
        submitBtn.disabled = !(isEidOk && isUserOk && passValid && allFilled);
    }
});