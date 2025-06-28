function makeMoveSuperField(buttonID) {
  makeMove(buttonID, true);
}

function deactivateSuperField(buttonID) {
  let button = document.getElementById(buttonID);
  button.onclick = () => makeMove(buttonID, false);
  button.style.backgroundColor = "grey";
}
