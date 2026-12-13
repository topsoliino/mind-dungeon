// Brief, realistic encouragement: acknowledge difficulty, trust capacity to learn, offer an achievable next step.
export const COMPANIONS=Object.freeze({
 pawlow:{name:'Pawlow',positive:['Wuff! Genau getroffen!','Das hast du dir gut erarbeitet!','Jawohl! Dein Abruf hat geklappt.','Stark, ein weiterer Lernschritt!'],negative:['Das war knifflig. Schau dir die Lösung an – du kannst daraus lernen!','Oh! Die Antwort passt noch nicht. Beim nächsten Abruf kannst du es anders versuchen.','Manche Karten brauchen mehr Anläufe. Ich traue dir zu, dass du sie lernst!','Schade! Die Erklärung hilft dir, den Unterschied zu erkennen.'],tips:['Auch schwierige Karten lassen sich Schritt für Schritt lernen.','Du musst nicht alles auf Anhieb wissen. Versuch es mit dem, was du schon weißt!','Du entscheidest dein Tempo. Eine Karte nach der anderen reicht.','Trau dich, dein Wissen abzurufen, auch wenn du noch unsicher bist.','Wenn du einen Fehler erkennst, kannst du deinen nächsten Versuch gezielt verändern.']},
 pingpong:{name:'Ping Pong',positive:['Gurr! Volltreffer!','Flügel hoch! Das war richtig.','Ping! Das Wissen ist gelandet.','Pong! Schön abgerufen!'],negative:['Oh, daneben gegurrt! Schau auf den entscheidenden Unterschied.','Das war eine schwierige Landung. Du kannst einen neuen Anflug versuchen.','Mist, die Antwort war falsch. Die Lösung zeigt dir, woran du weiterarbeiten kannst.','Gurr … nicht ganz. Ich glaube, du kannst dir das mit Wiederholung erarbeiten.'],tips:['Kleine Flügelschläge bringen dich auch voran!','Unsicher? Überleg, welche Antwort du begründen kannst.','Dein nächster Versuch darf anders aussehen als der letzte.','Eine schwierige Karte ist kein Urteil über deine Fähigkeiten.','Gurr! Du darfst dir Zeit nehmen und trotzdem an dich glauben.']},
 loewi:{name:'Dr. Loewi',positive:['Korrekt. Ein erfreulicher Befund.','Gut. Der Abruf war erfolgreich.','Ein überzeugendes Ergebnis.','Richtig. Sehr ordentlich.'],negative:['Nicht korrekt. Prüfen wir den entscheidenden Unterschied.','Die Antwort stimmt noch nicht. Vergleiche sie mit der Musterlösung.','Ein Fehlversuch. Eine erneute Abfrage kann hilfreich sein.','Interessant. Welche Annahme war hier ausschlaggebend?'],tips:['Ein kleiner Hinweis: Begründe deine Auswahl im Kopf.','Auch ein Fehlversuch liefert Informationen.','Wiederholung und aktiver Abruf sind sinnvoll.','Konzentrieren wir uns auf die nächste Frage.','Qualität vor Tempo.']}
});
const pick=(xs,random)=>xs[Math.min(xs.length-1,Math.floor(random()*xs.length))];
// A spotlight is scheduled by answer occurrence, not by render or answer correctness.
export function companionCue(previous,index,random=Math.random){
 if(previous?.index===index)return previous;
 const due=previous?.nextScene??index+Math.floor(random()*2),spotlight=index>=due;
 const roll=random(),id=roll<.5?'pawlow':roll<.8?'pingpong':'loewi',c=COMPANIONS[id];
 const sceneNumber=(previous?.sceneNumber??0)+Number(spotlight);
 return {index,id,positive:pick(c.positive,random),negative:pick(c.negative,random),spotlight,
 tip:spotlight&&sceneNumber%2===0?pick(c.tips,random):null,
 sceneNumber,nextScene:spotlight?index+3+Math.floor(random()*3):due};
}
export function showSpotlight(cue,feedback,seenIndex){return !!cue?.spotlight&&typeof feedback==='boolean'&&seenIndex!==cue.index}
