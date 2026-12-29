/**
 * Textos de las páginas que genera scripts/generar-paginas.mjs.
 *
 * Aquí no hay datos de producto: precios, piedras y plazos salen de la base.
 * Para añadir un idioma hay que rellenar las tres tablas y T.
 */

// Raíz que se busca en la descripción (sin acentos) → [singular, plural] por idioma.
// En alemán van en dativo, porque siempre siguen a «mit». `f` marca los femeninos.
export const PIEDRAS = {
  rubi:       { raiz: 'rubi',       es: ['rubí', 'rubíes'],           en: ['ruby', 'rubies'],            de: ['Rubin', 'Rubinen'],           fr: ['rubis', 'rubis'],              it: ['rubino', 'rubini'],         pt: ['rubi', 'rubis'] },
  diamante:   { raiz: 'diamante',   es: ['diamante', 'diamantes'],    en: ['diamond', 'diamonds'],       de: ['Diamant', 'Diamanten'],       fr: ['diamant', 'diamants'],         it: ['diamante', 'diamanti'],     pt: ['diamante', 'diamantes'] },
  zafiro:     { raiz: 'zafiro',     es: ['zafiro', 'zafiros'],        en: ['sapphire', 'sapphires'],     de: ['Saphir', 'Saphiren'],         fr: ['saphir', 'saphirs'],           it: ['zaffiro', 'zaffiri'],       pt: ['safira', 'safiras'] },
  esmeralda:  { raiz: 'esmeralda',  es: ['esmeralda', 'esmeraldas'],  en: ['emerald', 'emeralds'],       de: ['Smaragd', 'Smaragden'],       fr: ['émeraude', 'émeraudes'], f: 1, it: ['smeraldo', 'smeraldi'],     pt: ['esmeralda', 'esmeraldas'] },
  opalo:      { raiz: 'opalo',      es: ['ópalo', 'ópalos'],          en: ['opal', 'opals'],             de: ['Opal', 'Opalen'],             fr: ['opale', 'opales'], f: 1,       it: ['opale', 'opali'],           pt: ['opala', 'opalas'] },
  peridoto:   { raiz: 'peridoto',   es: ['peridoto', 'peridotos'],    en: ['peridot', 'peridots'],       de: ['Peridot', 'Peridoten'],       fr: ['péridot', 'péridots'],         it: ['peridoto', 'peridoti'],     pt: ['peridoto', 'peridotos'] },
  amatista:   { raiz: 'amatista',   es: ['amatista', 'amatistas'],    en: ['amethyst', 'amethysts'],     de: ['Amethyst', 'Amethysten'],     fr: ['améthyste', 'améthystes'], f: 1, it: ['ametista', 'ametiste'],   pt: ['ametista', 'ametistas'] },
  topacio:    { raiz: 'topacio',    es: ['topacio', 'topacios'],      en: ['topaz', 'topazes'],          de: ['Topas', 'Topasen'],           fr: ['topaze', 'topazes'], f: 1,     it: ['topazio', 'topazi'],        pt: ['topázio', 'topázios'] },
  aguamarina: { raiz: 'aguamarina', es: ['aguamarina', 'aguamarinas'], en: ['aquamarine', 'aquamarines'], de: ['Aquamarin', 'Aquamarinen'],  fr: ['aigue-marine', 'aigues-marines'], f: 1, it: ['acquamarina', 'acquemarine'], pt: ['água-marinha', 'águas-marinhas'] },
  turmalina:  { raiz: 'turmalina',  es: ['turmalina', 'turmalinas'],  en: ['tourmaline', 'tourmalines'], de: ['Turmalin', 'Turmalinen'],     fr: ['tourmaline', 'tourmalines'], f: 1, it: ['tormalina', 'tormaline'],  pt: ['turmalina', 'turmalinas'] }
};

// Solo se añade «natural» si la descripción del producto lo dice.
const NATURAL = {
  es: (n, pl) => `${n} natural${pl ? 'es' : ''}`,
  en: n => `natural ${n}`,
  de: (n, pl) => pl ? `natürlichen ${n}` : `natürlichem ${n === 'Diamant' ? 'Diamanten' : n}`,
  fr: (n, pl, f) => `${n} naturel${f ? 'le' : ''}${pl ? 's' : ''}`,
  it: (n, pl) => `${n} natural${pl ? 'i' : 'e'}`,
  pt: (n, pl) => `${n} natura${pl ? 'is' : 'l'}`
};
const PERA = { es: 'talla pera', en: '(pear shape)', de: 'in Tropfenform', fr: 'taille poire', it: 'taglio a goccia', pt: 'lapidação pera' };

export function nombrePiedra(tipo, l, plural, natural, pera) {
  const p = PIEDRAS[tipo];
  const n = p[l][plural ? 1 : 0];
  const base = natural ? NATURAL[l](n, plural, p.f) : n;
  return pera ? `${base} ${PERA[l]}` : base;
}

/** La piedra como encabezado de una fila. Solo el alemán cambia: ahí va en nominativo. */
export function etiquetaPiedra(tipo, l, plural, natural, pera) {
  let txt = nombrePiedra(tipo, l, plural, natural, pera);
  if (l === 'de') {
    const [s, dativo] = PIEDRAS[tipo].de;
    const n = plural ? (tipo === 'diamante' ? dativo : dativo.replace(/n$/, '')) : s;
    txt = (natural ? (plural ? 'natürliche ' : 'natürlicher ') : '') + n + (pera ? ' ' + PERA.de : '');
  }
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}

export const TIPOS = {
  collar:     { es: 'Colgante',   en: 'necklace', de: 'Halskette',    fr: 'Collier',            it: 'Collana',     pt: 'Colar' },
  pendientes: { es: 'Pendientes', en: 'earrings', de: 'Ohrringe',     fr: 'Boucles d’oreilles', it: 'Orecchini',   pt: 'Brincos' },
  anillo:     { es: 'Anillo',     en: 'ring',     de: 'Ring',         fr: 'Bague',              it: 'Anello',      pt: 'Anel' },
  pulsera:    { es: 'Pulsera',    en: 'bracelet', de: 'Armband',      fr: 'Bracelet',           it: 'Bracciale',   pt: 'Pulseira' },
  joya:       { es: 'Joya',       en: 'jewelry',  de: 'Schmuckstück', fr: 'Bijou',              it: 'Gioiello',    pt: 'Joia' }
};
const FORMAS = {
  corazon:  { es: 'corazón',  en: 'heart',  de: 'Herz',   fr: 'cœur',   it: 'cuore',  pt: 'coração' },
  luna:     { es: 'luna',     en: 'moon',   de: 'Mond',   fr: 'lune',   it: 'luna',   pt: 'lua' },
  flor:     { es: 'flor',     en: 'flower', de: 'Blüten', fr: 'fleur',  it: 'fiore',  pt: 'flor' },
  estrella: { es: 'estrella', en: 'star',   de: 'Stern',  fr: 'étoile', it: 'stella', pt: 'estrela' },
  cruz:     { es: 'cruz',     en: 'cross',  de: 'Kreuz',  fr: 'croix',  it: 'croce',  pt: 'cruz' }
};
export const ORO = {
  '':       { es: 'oro 18k',          en: '18k gold',        de: '18 Karat Gold',     fr: 'or 18 carats',       it: 'oro 18 carati',        pt: 'ouro 18k' },
  amarillo: { es: 'oro amarillo 18k', en: '18k yellow gold', de: '18 Karat Gelbgold', fr: 'or jaune 18 carats', it: 'oro giallo 18 carati', pt: 'ouro amarelo 18k' },
  rosa:     { es: 'oro rosa 18k',     en: '18k rose gold',   de: '18 Karat Roségold', fr: 'or rose 18 carats',  it: 'oro rosa 18 carati',   pt: 'ouro rosa 18k' }
};
const Y = { es: ' y ', en: ' and ', de: ' und ', fr: ' et ', it: ' e ', pt: ' e ' };

/** «Colgante flor de oro 18k con diamantes naturales», en cada idioma. */
export function titular(d, l) {
  const tipo = TIPOS[d.tipo][l], oro = ORO[d.color][l];
  const forma = d.forma ? FORMAS[d.forma][l] : '';
  const con = d.piedras.map(p => nombrePiedra(p.tipo, l, p.plural, p.natural, p.pera)).join(Y[l]);
  const f = forma ? ' ' + forma : '';
  switch (l) {
    case 'en': return `${oro}${f} ${tipo}${con && ' with ' + con}`;
    case 'de': return `${forma ? forma + '-' : ''}${tipo} aus ${oro}${con && ' mit ' + con}`;
    case 'fr': return `${tipo}${f} en ${oro}${con && ' avec ' + con}`;
    case 'it': return `${tipo}${f} in ${oro}${con && ' con ' + con}`;
    case 'pt': return `${tipo}${f} em ${oro}${con && ' com ' + con}`;
    default:   return `${tipo}${f} de ${oro}${con && ' con ' + con}`;
  }
}

// Los textos con números son funciones; si el dato no está en la base, la frase no se escribe.
export const T = {
  es: {
    nombre: 'Español', privacidad: 'Privacidad', guia: 'Por piedra y por precio', locale: 'es-ES', ruta: 'joyas',
    inicio: 'Inicio', coleccion: 'Joyas', info: 'Envíos y devoluciones', piezas: 'piezas',
    h1: 'Joyas de oro 18k con diamantes, rubíes y piedras naturales',
    tituloSeo: min => `Joyas de oro 18k con diamantes y rubí natural desde ${min}`,
    intro: (n, min, max) => `NAMNA Fine Jewelry vende por internet, desde España, colgantes y pendientes de oro de 18 quilates con diamantes y piedras naturales. La colección tiene ${n} piezas, con precios de ${min} a ${max}.`,
    envioGratis: 'Envío gratis y asegurado a toda la UE', con: x => `Con ${x}`, soloOro: 'Solo oro, sin piedras', hasta: x => `Hasta ${x}`, desde: x => `desde ${x}`,
    metal: 'Metal', metalValor: (oro) => `${oro} (750 milésimas)`, peso: 'Peso total', codigo: 'Referencia', precio: 'Precio',
    unidades: n => `${n} ${n === 1 ? 'piedra' : 'piedras'}`, total: 'en total',
    pedir: 'Pedir por WhatsApp', mensaje: (n, id) => `¡Hola! Me interesa esta pieza: ${n} (${id}). ¿Está disponible?`,
    atencion: 'Atendemos en español e inglés.', agotado: 'Agotado', quedan: n => n === 1 ? 'Queda 1 unidad' : `Quedan ${n} unidades`,
    condiciones: 'Envío, devoluciones y garantía',
    envio: (a, b) => `Envío gratis y asegurado a toda la UE. Entrega estimada: de ${a} a ${b} días hábiles.`,
    devolucion: (d, pct) => `Puedes devolver una pieza sin usar en los ${d} días siguientes a recibirla. El envío de la devolución lo paga el cliente.${pct ? ` Las devoluciones tienen un cargo del ${pct} % del valor, salvo que prefieras el importe completo como crédito para otra compra.` : ''} Las piezas personalizadas no se pueden devolver.`,
    garantia: 'Garantía contra defectos de fabricación: reparamos o cambiamos la pieza.',
    comprar: 'La compra se cierra por WhatsApp o correo. Antes de pagar recibes por escrito el precio final, la disponibilidad y los datos de envío. Se paga con transferencia o tarjeta.',
    mas: 'Otras piezas', ver: 'Ver toda la colección', actualizado: 'Ficha actualizada el', preguntas: 'Preguntas frecuentes',
    p: {
      cuanto: (x) => `¿Cuánto cuesta una joya de oro 18k con ${x}?`, cuantoR: (n, a, b) => a === b ? `En NAMNA hay ${n} ${n === 1 ? 'pieza' : 'piezas'}, a ${a}.` : `En NAMNA hay ${n} piezas, de ${a} a ${b}.`,
      natural: '¿Los diamantes son naturales o de laboratorio?', naturalR: 'Todos los diamantes de NAMNA son naturales, nunca de laboratorio. Cada ficha indica las piedras y sus quilates.',
      envio: '¿A qué países enviáis y cuánto tarda?', oro: '¿Qué significa oro de 18 quilates?', oroR: 'Es una aleación con un 75 % de oro puro (750 milésimas). Todas las piezas de NAMNA son de oro de 18 quilates.',
      compra: '¿Cómo se compra?', devolver: '¿Se puede devolver?'
    }
  },
  en: {
    nombre: 'English', privacidad: 'Privacy', guia: 'By stone and by price', locale: 'en-IE', ruta: 'jewelry',
    inicio: 'Home', coleccion: 'Jewelry', info: 'Shipping & returns', piezas: 'pieces',
    h1: '18k gold jewelry with natural diamonds, rubies and gemstones',
    tituloSeo: min => `18k gold jewelry with natural diamonds & rubies from ${min}`,
    intro: (n, min, max) => `NAMNA Fine Jewelry sells 18k gold necklaces and earrings with diamonds and natural gemstones online, from Spain. The collection has ${n} pieces, priced from ${min} to ${max}.`,
    envioGratis: 'Free insured shipping across the EU', con: x => `With ${x}`, soloOro: 'Gold only, no stones', hasta: x => `Up to ${x}`, desde: x => `from ${x}`,
    metal: 'Metal', metalValor: (oro) => `${oro} (750 fineness)`, peso: 'Total weight', codigo: 'Reference', precio: 'Price',
    unidades: n => `${n} ${n === 1 ? 'stone' : 'stones'}`, total: 'total',
    pedir: 'Order via WhatsApp', mensaje: (n, id) => `Hello! I am interested in this piece: ${n} (${id}). Is it available?`,
    atencion: 'We reply in English and Spanish.', agotado: 'Sold out', quedan: n => `Only ${n} left`,
    condiciones: 'Shipping, returns and warranty',
    envio: (a, b) => `Free insured shipping across the EU. Estimated delivery: ${a} to ${b} business days.`,
    devolucion: (d, pct) => `You can return an unworn piece within ${d} days of receiving it. The customer pays for return shipping.${pct ? ` Returns carry a charge of ${pct}% of the value, unless you prefer the full amount as store credit.` : ''} Personalised pieces cannot be returned.`,
    garantia: 'Warranty against manufacturing defects: we repair or replace the piece.',
    comprar: 'Orders are completed via WhatsApp or email. Before paying you receive the final price, availability and shipping details in writing. Payment is by bank transfer or card.',
    mas: 'Other pieces', ver: 'See the full collection', actualizado: 'Page updated on', preguntas: 'Frequently asked questions',
    p: {
      cuanto: (x) => `How much does 18k gold jewelry with ${x} cost?`, cuantoR: (n, a, b) => a === b ? `NAMNA has ${n} ${n === 1 ? 'piece' : 'pieces'} at ${a}.` : `NAMNA has ${n} pieces, from ${a} to ${b}.`,
      natural: 'Are the diamonds natural or lab-grown?', naturalR: 'All NAMNA diamonds are natural, never lab-grown. Each page lists the stones and their carat weight.',
      envio: 'Where do you ship and how long does it take?', oro: 'What does 18k gold mean?', oroR: 'It is an alloy with 75% pure gold (750 fineness). Every NAMNA piece is made in 18k gold.',
      compra: 'How do I buy?', devolver: 'Can I return a piece?'
    }
  },
  de: {
    nombre: 'Deutsch', privacidad: 'Datenschutz', guia: 'Nach Stein und Preis', locale: 'de-DE', ruta: 'schmuck',
    inicio: 'Startseite', coleccion: 'Schmuck', info: 'Versand & Rückgabe', piezas: 'Schmuckstücke',
    h1: 'Schmuck aus 18 Karat Gold mit natürlichen Diamanten, Rubinen und Edelsteinen',
    tituloSeo: min => `Schmuck aus 18 Karat Gold mit Diamanten und Rubin ab ${min}`,
    intro: (n, min, max) => `NAMNA Fine Jewelry verkauft online aus Spanien Halsketten und Ohrringe aus 18 Karat Gold (750er Gold) mit Diamanten und natürlichen Edelsteinen. Die Kollektion umfasst ${n} Schmuckstücke zu Preisen von ${min} bis ${max}.`,
    envioGratis: 'Kostenloser, versicherter Versand in die gesamte EU', con: x => `Mit ${x}`, soloOro: 'Nur Gold, ohne Steine', hasta: x => `Bis ${x}`, desde: x => `ab ${x}`,
    metal: 'Metall', metalValor: (oro) => `${oro} (750er Gold)`, peso: 'Gesamtgewicht', codigo: 'Referenz', precio: 'Preis',
    unidades: n => `${n} ${n === 1 ? 'Stein' : 'Steine'}`, total: 'gesamt',
    pedir: 'Per WhatsApp bestellen', mensaje: (n, id) => `Hallo! Ich interessiere mich für dieses Schmuckstück: ${n} (${id}). Ist es verfügbar?`,
    atencion: 'Wir antworten auf Englisch und Spanisch.', agotado: 'Ausverkauft', quedan: n => `Nur noch ${n} verfügbar`,
    condiciones: 'Versand, Rückgabe und Garantie',
    envio: (a, b) => `Kostenloser, versicherter Versand in die gesamte EU. Voraussichtliche Lieferzeit: ${a} bis ${b} Werktage.`,
    devolucion: (d, pct) => `Ungetragene Schmuckstücke können innerhalb von ${d} Tagen nach Erhalt zurückgegeben werden. Die Kosten der Rücksendung trägt der Kunde.${pct ? ` Bei Rückgaben wird eine Gebühr von ${pct} % des Wertes berechnet, es sei denn, Sie wählen den vollen Betrag als Guthaben.` : ''} Personalisierte Stücke sind von der Rückgabe ausgeschlossen.`,
    garantia: 'Garantie bei Herstellungsfehlern: Wir reparieren oder ersetzen das Schmuckstück.',
    comprar: 'Die Bestellung erfolgt per WhatsApp oder E-Mail. Vor der Zahlung erhalten Sie den Endpreis, die Verfügbarkeit und die Versanddaten schriftlich. Bezahlt wird per Überweisung oder Karte.',
    mas: 'Weitere Schmuckstücke', ver: 'Gesamte Kollektion ansehen', actualizado: 'Seite aktualisiert am', preguntas: 'Häufige Fragen',
    p: {
      cuanto: (x) => `Was kostet Schmuck aus 18 Karat Gold mit ${x}?`, cuantoR: (n, a, b) => a === b ? `NAMNA hat ${n} ${n === 1 ? 'Schmuckstück' : 'Schmuckstücke'} für ${a}.` : `NAMNA hat ${n} Schmuckstücke von ${a} bis ${b}.`,
      natural: 'Sind die Diamanten natürlich oder aus dem Labor?', naturalR: 'Alle Diamanten von NAMNA sind natürlich, niemals im Labor gezüchtet. Jede Seite nennt die Steine und ihr Karatgewicht.',
      envio: 'Wohin wird geliefert und wie lange dauert es?', oro: 'Was bedeutet 18 Karat Gold?', oroR: 'Es ist eine Legierung mit 75 % reinem Gold (750er Gold). Alle Schmuckstücke von NAMNA sind aus 18 Karat Gold.',
      compra: 'Wie kaufe ich ein Schmuckstück?', devolver: 'Kann ich ein Schmuckstück zurückgeben?'
    }
  },
  fr: {
    nombre: 'Français', privacidad: 'Confidentialité', guia: 'Par pierre et par prix', locale: 'fr-FR', ruta: 'bijoux',
    inicio: 'Accueil', coleccion: 'Bijoux', info: 'Livraison et retours', piezas: 'bijoux',
    h1: 'Bijoux en or 18 carats avec diamants, rubis et pierres naturelles',
    tituloSeo: min => `Bijoux en or 18 carats avec diamants et rubis naturels dès ${min}`,
    intro: (n, min, max) => `NAMNA Fine Jewelry vend en ligne, depuis l’Espagne, des colliers et des boucles d’oreilles en or 18 carats (or 750) avec des diamants et des pierres naturelles. La collection compte ${n} bijoux, de ${min} à ${max}.`,
    envioGratis: 'Livraison gratuite et assurée dans toute l’UE', con: x => `Avec ${x}`, soloOro: 'Or seul, sans pierres', hasta: x => `Jusqu’à ${x}`, desde: x => `dès ${x}`,
    metal: 'Métal', metalValor: (oro) => `${oro} (750 millièmes)`, peso: 'Poids total', codigo: 'Référence', precio: 'Prix',
    unidades: n => `${n} ${n === 1 ? 'pierre' : 'pierres'}`, total: 'au total',
    pedir: 'Commander par WhatsApp', mensaje: (n, id) => `Bonjour ! Ce bijou m’intéresse : ${n} (${id}). Est-il disponible ?`,
    atencion: 'Nous répondons en anglais et en espagnol.', agotado: 'Épuisé', quedan: n => `Plus que ${n} en stock`,
    condiciones: 'Livraison, retours et garantie',
    envio: (a, b) => `Livraison gratuite et assurée dans toute l’UE. Délai estimé : ${a} à ${b} jours ouvrés.`,
    devolucion: (d, pct) => `Vous pouvez retourner un bijou non porté dans les ${d} jours suivant sa réception. Les frais de retour sont à la charge du client.${pct ? ` Des frais de ${pct} % de la valeur s’appliquent aux retours, sauf si vous préférez le montant total en avoir.` : ''} Les bijoux personnalisés ne peuvent pas être retournés.`,
    garantia: 'Garantie contre les défauts de fabrication : nous réparons ou remplaçons le bijou.',
    comprar: 'La commande se fait par WhatsApp ou par e-mail. Avant de payer, vous recevez par écrit le prix final, la disponibilité et les informations de livraison. Paiement par virement ou par carte.',
    mas: 'Autres bijoux', ver: 'Voir toute la collection', actualizado: 'Page mise à jour le', preguntas: 'Questions fréquentes',
    p: {
      cuanto: (x) => `Combien coûte un bijou en or 18 carats avec ${x} ?`, cuantoR: (n, a, b) => a === b ? `NAMNA propose ${n} ${n === 1 ? 'bijou' : 'bijoux'} à ${a}.` : `NAMNA propose ${n} bijoux, de ${a} à ${b}.`,
      natural: 'Les diamants sont-ils naturels ou de laboratoire ?', naturalR: 'Tous les diamants NAMNA sont naturels, jamais de laboratoire. Chaque page indique les pierres et leur poids en carats.',
      envio: 'Où livrez-vous et en combien de temps ?', oro: 'Que signifie or 18 carats ?', oroR: 'C’est un alliage contenant 75 % d’or pur (750 millièmes). Tous les bijoux NAMNA sont en or 18 carats.',
      compra: 'Comment acheter ?', devolver: 'Puis-je retourner un bijou ?'
    }
  },
  it: {
    nombre: 'Italiano', privacidad: 'Privacy', guia: 'Per pietra e per prezzo', locale: 'it-IT', ruta: 'gioielli',
    inicio: 'Home', coleccion: 'Gioielli', info: 'Spedizioni e resi', piezas: 'gioielli',
    h1: 'Gioielli in oro 18 carati con diamanti, rubini e pietre naturali',
    tituloSeo: min => `Gioielli in oro 18 carati con diamanti e rubino naturale da ${min}`,
    intro: (n, min, max) => `NAMNA Fine Jewelry vende online, dalla Spagna, collane e orecchini in oro 18 carati (oro 750) con diamanti e pietre naturali. La collezione comprende ${n} gioielli, con prezzi da ${min} a ${max}.`,
    envioGratis: 'Spedizione gratuita e assicurata in tutta l’UE', con: x => `Con ${x}`, soloOro: 'Solo oro, senza pietre', hasta: x => `Fino a ${x}`, desde: x => `da ${x}`,
    metal: 'Metallo', metalValor: (oro) => `${oro} (750 millesimi)`, peso: 'Peso totale', codigo: 'Riferimento', precio: 'Prezzo',
    unidades: n => `${n} ${n === 1 ? 'pietra' : 'pietre'}`, total: 'in totale',
    pedir: 'Ordina su WhatsApp', mensaje: (n, id) => `Ciao! Sono interessato a questo gioiello: ${n} (${id}). È disponibile?`,
    atencion: 'Rispondiamo in inglese e spagnolo.', agotado: 'Esaurito', quedan: n => n === 1 ? 'Ne resta solo 1' : `Ne restano solo ${n}`,
    condiciones: 'Spedizione, resi e garanzia',
    envio: (a, b) => `Spedizione gratuita e assicurata in tutta l’UE. Consegna stimata: da ${a} a ${b} giorni lavorativi.`,
    devolucion: (d, pct) => `Puoi restituire un gioiello non indossato entro ${d} giorni dalla consegna. Le spese di reso sono a carico del cliente.${pct ? ` Ai resi si applica un costo del ${pct}% del valore, a meno che tu non preferisca l’importo completo come credito.` : ''} I gioielli personalizzati non possono essere restituiti.`,
    garantia: 'Garanzia contro i difetti di fabbricazione: ripariamo o sostituiamo il gioiello.',
    comprar: 'L’acquisto si conclude su WhatsApp o via e-mail. Prima di pagare ricevi per iscritto il prezzo finale, la disponibilità e i dati di spedizione. Si paga con bonifico o carta.',
    mas: 'Altri gioielli', ver: 'Vedi tutta la collezione', actualizado: 'Pagina aggiornata il', preguntas: 'Domande frequenti',
    p: {
      cuanto: (x) => `Quanto costa un gioiello in oro 18 carati con ${x}?`, cuantoR: (n, a, b) => a === b ? `NAMNA ha ${n} ${n === 1 ? 'gioiello' : 'gioielli'} a ${a}.` : `NAMNA ha ${n} gioielli, da ${a} a ${b}.`,
      natural: 'I diamanti sono naturali o di laboratorio?', naturalR: 'Tutti i diamanti NAMNA sono naturali, mai di laboratorio. Ogni scheda indica le pietre e la loro caratura.',
      envio: 'Dove spedite e in quanto tempo?', oro: 'Che cosa significa oro 18 carati?', oroR: 'È una lega con il 75% di oro puro (750 millesimi). Tutti i gioielli NAMNA sono in oro 18 carati.',
      compra: 'Come si acquista?', devolver: 'Posso restituire un gioiello?'
    }
  },
  pt: {
    nombre: 'Português', privacidad: 'Privacidade', guia: 'Por pedra e por preço', locale: 'pt-PT', ruta: 'joias',
    inicio: 'Início', coleccion: 'Joias', info: 'Envios e devoluções', piezas: 'peças',
    h1: 'Joias em ouro 18k com diamantes, rubis e pedras naturais',
    tituloSeo: min => `Joias em ouro 18k com diamantes e rubi natural desde ${min}`,
    intro: (n, min, max) => `A NAMNA Fine Jewelry vende online, a partir de Espanha, colares e brincos em ouro de 18 quilates (ouro 750) com diamantes e pedras naturais. A coleção tem ${n} peças, com preços de ${min} a ${max}.`,
    envioGratis: 'Envio grátis e segurado para toda a UE', con: x => `Com ${x}`, soloOro: 'Só ouro, sem pedras', hasta: x => `Até ${x}`, desde: x => `desde ${x}`,
    metal: 'Metal', metalValor: (oro) => `${oro} (750 milésimas)`, peso: 'Peso total', codigo: 'Referência', precio: 'Preço',
    unidades: n => `${n} ${n === 1 ? 'pedra' : 'pedras'}`, total: 'no total',
    pedir: 'Encomendar por WhatsApp', mensaje: (n, id) => `Olá! Tenho interesse nesta peça: ${n} (${id}). Está disponível?`,
    atencion: 'Respondemos em inglês e espanhol.', agotado: 'Esgotado', quedan: n => n === 1 ? 'Resta 1 unidade' : `Restam ${n} unidades`,
    condiciones: 'Envio, devoluções e garantia',
    envio: (a, b) => `Envio grátis e segurado para toda a UE. Entrega estimada: ${a} a ${b} dias úteis.`,
    devolucion: (d, pct) => `Pode devolver uma peça não usada no prazo de ${d} dias após a receção. O envio da devolução é pago pelo cliente.${pct ? ` As devoluções têm um custo de ${pct}% do valor, exceto se preferir o montante total em crédito.` : ''} As peças personalizadas não podem ser devolvidas.`,
    garantia: 'Garantia contra defeitos de fabrico: reparamos ou substituímos a peça.',
    comprar: 'A compra é concluída por WhatsApp ou e-mail. Antes de pagar, recebe por escrito o preço final, a disponibilidade e os dados de envio. O pagamento é feito por transferência ou cartão.',
    mas: 'Outras peças', ver: 'Ver toda a coleção', actualizado: 'Página atualizada em', preguntas: 'Perguntas frequentes',
    p: {
      cuanto: (x) => `Quanto custa uma joia em ouro 18k com ${x}?`, cuantoR: (n, a, b) => a === b ? `A NAMNA tem ${n} ${n === 1 ? 'peça' : 'peças'} a ${a}.` : `A NAMNA tem ${n} peças, de ${a} a ${b}.`,
      natural: 'Os diamantes são naturais ou de laboratório?', naturalR: 'Todos os diamantes da NAMNA são naturais, nunca de laboratório. Cada página indica as pedras e os seus quilates.',
      envio: 'Para onde enviam e quanto demora?', oro: 'O que significa ouro de 18 quilates?', oroR: 'É uma liga com 75% de ouro puro (750 milésimas). Todas as peças da NAMNA são em ouro de 18 quilates.',
      compra: 'Como se compra?', devolver: 'Posso devolver uma peça?'
    }
  }
};
