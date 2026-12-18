const button = document.getElementById("file-add");
const fileInput = document.getElementById("file-input");

let totalSize = 0;

function downloadURI(uri) 
{
    var link = document.createElement("a");
    link.href = uri;
    link.click();
}

async function whoAmI() {
  const response = await fetch('/whoami');

  if (!response.ok) {
    return;
  }

  return response.json();
}

function redirectToErrorPage(error)
{
  window.location.href = '/error?error=' + error;
};

async function removeFile(filename)
{
  const response = await fetch('/remove/' + filename);

  if (!response.ok) {
    return false;
  }

  if (response.status == 200) {
    return true;
  }
}

function formatFileSize(bytes) {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];

    let i = 0;

    while (bytes >= 1024 && i < units.length - 1) {
        bytes /= 1024;
        i++;
    }

    return `${Math.round(bytes * 10) / 10} ${units[i]}`;
}

async function reloadFiles()
{
  totalSize = 0;
  const user = await whoAmI();

  if (!user)
    return;

  const div = document.getElementById("file-list");

  while (div.firstChild)
  {
    div.removeChild(div.firstChild);
  }

  const response = await fetch("/getlist/" + user.id);
  const json = await response.json();

  for (let i = 0; i < json.length; i++) {
    const file = json[i];
    totalSize += file.filesize;

    const childDiv = document.createElement("div");
    childDiv.classList.add("file-object");

    const fileNameSpan = document.createElement("span");
    fileNameSpan.classList.add("file-name");
    fileNameSpan.textContent = file.filename;
    childDiv.appendChild(fileNameSpan);

    const sizeSpan = document.createElement("span");
    sizeSpan.classList.add("file-size");
    sizeSpan.textContent = formatFileSize(file.filesize);
    childDiv.appendChild(sizeSpan);

    const deleteButton = document.createElement('button');
    deleteButton.classList.add("delete-button");
    childDiv.appendChild(deleteButton);

    deleteButton.addEventListener('click', async () => {
      const divOfButton = button.closest(".file-object");
      const filename = divOfButton.querySelector(".file-name").textContent;

      if (await removeFile(filename)) {
        location.reload();
      }
    });

    const button = document.createElement("button");
    button.classList.add("download-button");
    childDiv.appendChild(button);

    button.addEventListener('click', () => {
      const divOfButton = button.closest(".file-object");
      const filename = divOfButton.querySelector(".file-name").textContent;

      downloadURI('/download/' + filename);
    })

    div.appendChild(childDiv);
  }

  const totalSizeLabel = document.getElementById("totalSizeLabel");
  totalSizeLabel.textContent = "You currently have " + formatFileSize(totalSize) + " of data uploaded.";
}

reloadFiles();
console.log("Reloaded files.");

button.addEventListener("mouseup", () => {
    fileInput.click();
});

function readFile(file, funct) {
  var reader = new FileReader();
  reader.onload = function(event) {
    funct(event);
  }

  reader.readAsText(file)
}

document.getElementById('file-input').addEventListener('change', async function(event) {
  for (file of document.getElementById('file-input').files) {
    console.log("Sending fetch to /upload.");
    const response = await fetch('/upload', {
        method: 'POST',
        headers: {'Content-Type': 'application/octet-stream', 'X-FileName': file.name, 'X-FileSize': file.size},
        body: file,
    });

    if (response.status == 409) {
      redirectToErrorPage(encodeURI("The file uploaded the same file name as another one in your list."));
      return;
    }

    if (response.status == 413) {
      redirectToErrorPage(encodeURI("The file, " + file.name + ", pushes the total size of files over your given limit. Please free up space or try to compress the file."));
      return;
    }
  }

  window.location.reload();
});

document.getElementById("account-settings").addEventListener('click', async function(ev) {
  const userIdentity = await whoAmI();
  window.location.href = "/account/" + userIdentity.id;
})


