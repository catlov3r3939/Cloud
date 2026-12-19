async function main() {
    const settingArea = document.getElementById('tab-div');
    const username    = document.getElementById('username');

    async function getUsername() {
        const response = await fetch('/whoami');
        const usernameVar = await response.json();

        return usernameVar.username;
    }

    username.textContent = await getUsername();

    // Create all divs
    // Add them into settingArea

    const settings = new Map([
        ["Delete Account", ["button", "Delete"]],
        ["Change Password", ["type", "New password here..."]],
        ["Delete All Files", ["button", "Delete All"]]
    ])

    function settingDiv(title) {
        const div = document.createElement('div');
        div.className = "setting-tab";

        const titleSpan = document.createElement('span');
        titleSpan.textContent = title;
        titleSpan.className = "setting-title";

        div.appendChild(titleSpan);

        return div;
    }

    for (const [key, value] of settings) {
        let settingTab = settingDiv(key);

        if (value[0] == "button") {
            const form = document.createElement('form');
            form.action = '/settings/api/' + encodeURI(key);
            form.method = "POST";

            const button = document.createElement('input');
            button.type = "submit";
            button.className = "setting-button";
            button.value = value[1];

            form.appendChild(button);
            settingTab.appendChild(form);
        } else if (value[0] == "type") {
            const form = document.createElement('form');
            form.action = '/settings/api/' + encodeURI(key);
            form.method = "POST";

            const typeIn = document.createElement('input');
            typeIn.className = "setting-text";
            typeIn.type = "text";
            typeIn.size = 1;
            typeIn.name = "passwordString";
            typeIn.placeholder = value[1];

            const button = document.createElement('input');
            button.type = "submit";
            button.className = "setting-button";
            button.value = "Submit";

            form.appendChild(typeIn);
            form.appendChild(button);
            settingTab.appendChild(form);
        }

        settingArea.appendChild(settingTab);
    }
}

main();

