function makeMoveSuperField(buttonID){
    
    deactivateSuperField(buttonID);
    makeMove(buttonID, true);

}

function deactivateSuperField(buttonID){
// TODO REMOVE DB ENTRY OF SUPERFIELD
    let button = document.getElementById(buttonID);
    button.onclick = () => makeMove(buttonID,false);
    button.style.backgroundColor = "grey";
     
}