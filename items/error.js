let errorMessage = document.getElementById("error-message");

const queryString = window.location.search;
const URLParams = new URLSearchParams(queryString);

errorMessage.textContent = 'Error Given: ' + decodeURI(URLParams.get('error'));