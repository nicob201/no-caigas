import { containsWord } from '../../../src/game/words'

// What nobody reads on screen, whoever wrote it. Better to lose a good message than to show a bad one.
// Most words come from two public lists, plus Rioplatense ones:
// - words/cuss, MIT, Copyright (c) 2016 Titus Wormer: https://github.com/words/cuss
// - LDNOOBW, CC BY 4.0, Copyright (c) 2012-2020 Shutterstock, Inc.: https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words
// Licenses: THIRD_PARTY_NOTICES.md.
// Left out on purpose: the everyday words those lists carry ("huevo", "leche", "pico", "compañero").

// Any word that starts like these, alone or after "re", so no form of them gets through. Written without accents.
// They are matched with every repetition collapsed ("boluudo"), so none may need a doubled letter.
const stems = /(?<!\p{L})(?:re|requete|recontra)?(?:chup|bolud|pelotud|pendej|mierd|garch|idiot|imbecil|estupid|tarad|pajer|mogolic|ojet|soret|conchud|culiad|culead|pute|put(?:it|az|on)|forr?az|culaz|trolaz|cabron|culit|tontit|subnormal|retardad|jod|cag)/iu

// Matched as whole words or phrases.
const words = `
abanto, abrazafarolas, acabada, adefesio, adufe, aguayon, alcornoque, alfeñique, andorga, andurriasmo, aniz,
arrastracueros, arrecho, artaban, asno, asquerosa, asqueroso, atarre, avergallon, ayotes, baboso, balurde, barrabas,
barriobajero, bastardo, bebecharcos, bellaco, belloto, berzotas, besugo, boba, bobalicon, bobas, bobo, bobos,
bocabuzon, bocachancla, bocallanta, bollera, boquimuelle, borondanga, borrico, bosta, bostazo, botarate, brisco,
bruta, bucha, bufarron, bujarra, bujarron, burundanga, butifarra, cabecipelao, cabestro, cabezaalberca, cabezabuque,
cabezahueca, cabron, cabrona, cabrones, caca, cachapera, cachilo, cachimba, cachufleta, cafre, cajeta, calabazo,
calambuco, calamidad, calduo, calientahielos, callate, calzamonas, cansalmas, cantamañanas, cara de pupu,
caracaballo, caracarton, caraculo, caraflema, carajaula, carajo, carajos, carajote, carapapa, carapijo, carcaman,
carcamana, cazurro, cenutrio, ceporro, cernicalo, cerote, chacon, chancay, chanta, chapero, charran, chichi, chifar,
chiflada, chiflado, chimar, chinga a madre, chinga tu madre, chingado, chingar, chiquilicuatre, chirimbaina, chota,
chotas, choto, chotos, chucha, cierrabares, cipote, cocheche, cocones, coger, cogida, cojido, cojieron, cojiste,
cojones, colgazon, colipato, colison, collofe, colloma, comebolsas, comechapas, comeflores, comemierda, comestacas,
concha, concha de tu madre, coprofagia, coquimbanos, cornuda, cornudo, coronta, corota, corotas, corozo, cotorra,
coyoles, coyones, coyos, coña, coño, cretino, crica, cuacha, cuaresmeño, cuates, cuca, cucon, cucona, cueco,
cuerpoescombro, culamen, culear, culero, culo, culopollo, culos, cuyones, decrepita, decrepito, descerebrado,
desgarracalzas, desgraciada, desgraciado, desgraciarse, dondiego, donnadie, echacantos, ejarramantas, el puto ese,
el puto que te pario, empiernarse, emputado, emputecido, en bolas, energumeno, esbaratabailes, escolimoso,
escornacabras, esperma, estafiate, estulto, fachar, fanfosquero, fantoche, fariseo, fiesta de salchichas, fifar,
filiberto, filimincias, fleto, foligoso, follador, follar, forra, forrar, forras, forro, forros, fulastre, fundillo,
gaga, ganapan, ganapio, gandul, garca, garcas, garompa, gaznapiro, gañan, gil, gila, giles, gilipichis, gilipollas,
gilipuertas, giraesquinas, gorrino, gorrumino, groncha, groncho, guaranga, güebo, guitarro, gurriato,
habahela, hacer una mamada, hacer una paja, haciendo el amor, hdp, hija de puta, hijaputa, hijo de mil putas,
hijo de puta, hijoputa, huelegateras, huevon, ignorante, infeliz, inútil, inútiles, jilipollas, kapullo, kilombo,
la puta que te pario, la puta que te recontrapario, lacra, lacras, ladilla, lamecharcos, lameculos, lamehuevos,
lameplatos, las bolas, las pelotas, lechuguino, lerdo, letrin, lloramigas, lolas, lpm, lumbreras, maciza, macizorra,
maganto, majadero, malandro, malasangre, malasombra, maldita, maldito, maleton, malparido, mamada, mamahuevo, mamar,
mamarla, mamerta, mamerto, mamey, mamon, mamona, mamplora, mamporrero, manegueta, mangarran, mangurrian, maraco,
marica, maricon, maricona, mariconazo, maricos, mariposon, marujo, mastuerzo, masturbacion, matacandiles, mayate,
meapilas, mecos, mentecato, mequetrefe, merluzo, metemuertos, metijaco, mindundi, minga, misteriosa, misterioso,
mojar el bizcocho, mojar el chingolo, momia, momias, morlaco, morroestufa, morrongo, muerdesartenes, mugrienta,
mugriento, nabo, naco, nazi, negrada, ninfo, nojoda, olvidadiza, olvidadizo, orate, ortiva, orto, otaria, otario,
pagafantas, paja, pajeado, pajearse, palurdo, pamplinas, panarra, panocha, panoli, papafrita, papallona, papanatas,
papayona, papirote, pardillo, pargo, parguela, pasmarote, pasmasuegras, pataliebre, patan, pavada, pavadas,
pavitonto, pazguato, pecholata, pedo, pedorro, peinabombillas, peinaovejas, pelagallos, pelagambas, pelagatos,
pelatigres, pelazarzas, pelele, pelma, percebe, perrocostra, perroflauta, pervertido, pete, peterete,
petimetre, pezon, picapleitos, picha, pichabrava, pija, pijas, pijo, pillavispas, piltrafa, pinchauvas, pinga,
pintamonas, piojoso, pitañoso, pito, pitofloro, plomo, pocasluces, polla, pollas, pollopera, polvazo, poronga, poto,
pringao, prostituta, prostituto, puta, putada, putas, putica, puto, putona, putos, quilombo, quitahipos, racista,
ramera, rastrapajo, reata, rebañasandias, remame, reputa, reputas, reputo, reputos, retrasada mental,
retrasado mental, reconcha, revientabaules, riata,
ridícula, ridículo, rieleches, robaperas, roñosa, roñoso, rulacho, sabandija, sacamuelas, sadico,
sanguijuela, semen, senil, seno, senos, sexo, sexo oral, sinentraero, singar, sinsustancia, sobarsela, sobo,
sonajas, sonsa, sonso, sopladores, soplagaitas, soplaguindas, soplanucas, soplapollas, sosco, sudaca, tagarote,
tajarse, tanate, tereso, teta, tetas, tetas grandes, tetona, tia buena, tio bueno, tiralevitas, tocapelotas, tocho,
tolai, tolete, tompeates, tonta, tontaco, tontas, tonto, tontos, tontucio, tortillera, totona, tragaldabas,
tragasables, transar, travesti, trincar, trola, trolas, trolo, trolos, tuercebotas, tunante, vejestorio, verga,
vergallito, vergallo, villera, villero, violador, violar, voltearse la rosca, voltearse la tortilla, vulva, yegua,
zamacuco, zambombo, zampabollos, zamugo, zangano, zarrapastroso, zascandil, zonza, zonzo, zopenco, zorra, zote,
zullenco, zurcefrenillos, ñema, ñorro`.split(/,\s*/).map((word) => word.trim())

export function isOffensive(text: string) {
  const plain = text
    .normalize('NFD')
    .replace(/[\u0301\u0308]/g, '') // the accents, not the ñ
    .normalize('NFC')
    .replace(/(\p{L})\1{2,}/giu, '$1') // "Boluuudo" is read as "boludo"
    .replace(/bolas de frailes?/gi, ' ') // a pastry, not "las bolas"
  return stems.test(plain.replace(/(\p{L})\1/giu, '$1')) || containsWord(plain, words)
}
