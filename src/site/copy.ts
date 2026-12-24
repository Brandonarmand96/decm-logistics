export type Lang = "en" | "fr";

const en = {
  nav: { services: "Services", routes: "Routes", tracking: "Tracking", about: "About", signIn: "Sign in", quote: "Request a quote", other: "Français", menu: "Menu", close: "Close", main: "Main", home: "DECM Nexus home" },
  foot: { track: "Track a shipment", portal: "Client sign in", note: "Customs declarations are filed by licensed brokers." },
  sample: "Sample",
  meta: {
    home: ["DECM Nexus | Customs clearance and inland delivery", "Customs clearance and road delivery from the ports of Douala and Kribi to Yaoundé, northern Cameroon, Chad and the Central African Republic."],
    services: ["Services | DECM Nexus", "Customs clearance, freight and road transport, warehousing, procurement, a managed logistics desk and humanitarian logistics."],
    tracking: ["Track a shipment | DECM Nexus", "Follow a DECM Nexus shipment by its number."],
    quote: ["Request a quote | DECM Nexus", "Tell us what you are moving and a coordinator will call you, then send a written quote."],
    about: ["About and contact | DECM Nexus", "How DECM Nexus runs a job, and how to reach us."],
  },
  home: {
    title: "We clear your cargo and deliver it inland",
    lede: "From the ports of Douala and Kribi to Yaoundé, northern Cameroon, Chad and the Central African Republic.",
    art: "A gold DECM Nexus container being lowered from a crane onto a waiting truck, with Mount Cameroon behind the port",
    quick: "Quick start", track: "Track", getQuote: "Get a quote", held: "Cargo held?",
    number: "Shipment number", trackBtn: "Track shipment",
    from: "Coming from", fromHint: "Port, city or supplier", to: "Going to", toHint: "City or site", next: "Continue",
    heldText: "We can take over a shipment another agent started. Tell us where it is held, and have the bill of lading and any customs notice ready.", heldBtn: "Send us the details",
    routes: "Where we deliver", routesText: "We report from each stop on the line. Northbound and Bangui cargo separate at Garoua-Boulaï, where transit papers are checked again. Diagram not to scale.",
    map: "Route diagram. From Douala and Kribi through Edéa, Yaoundé and Bertoua to Garoua-Boulaï, then north to N’Djamena or east to Bangui", sea: "Atlantic", chad: "Chad", car: "Central African Republic",
    invoice: "Commercial invoice", packing: "Packing list", papers: "BuildCore Projects, generators", crate: "Crate", total: "Total", weight: "2,005 kg",
    papersTitle: "The totals match. Customs would still stop this.", papers1: "Crates 3 and 4 have different weights on the two papers. We compare your documents line by line before the ship arrives, while the supplier can still correct them.", papers2: "A licensed broker then files the declaration. You get the duty receipt.", papersLink: "How customs clearance works", papersSample: "Sample documents",
    other: "Other work we do", all: "See all services", dock: "A forklift loading crates into a container at a warehouse dock",
    otherList: [["Freight and road transport", "Containers, pallets and heavy equipment by sea, air or truck."], ["Warehousing", "Storage, with dispatch to your sites."], ["Procurement", "We source goods and inspect them before you pay the balance."], ["Managed logistics desk", "For companies without a logistics team. Billed monthly."], ["Humanitarian logistics", "Relief supplies with distribution records for donors."]],
    proof: "You get a signed record of the delivery", proofText: "The receiver counts the goods and signs on the driver’s phone. The record stays with your invoice and customs papers, so your accounts team has it at audit time.",
    record: "Delivery record", signed: "Signed by the receiver", signature: "Receiver signature",
    recordRows: [["Shipment", "DNX-2049"], ["Delivered to", "Site store, Bertoua"], ["Date", "Mon 14 Dec, 10:20"], ["Counted", "36 of 36 boxes"], ["Damage", "None noted"]],
  },
  services: {
    title: "Services", lede: "Customs clearance and road delivery are our main work. The other four can be added to the same shipment or ordered separately.", nav: "Services on this page",
    names: ["Customs clearance", "Freight and road transport", "Warehousing", "Procurement", "Managed logistics desk", "Humanitarian logistics"],
    customs: ["We handle import, export and transit declarations. Before you commit to a purchase, we can estimate what the goods will cost once they reach your site.", "Duties are quoted as an estimate until customs has assessed the declaration. Licensed brokers do the filing."],
    landed: "Landed cost estimate, XAF", landedRows: [["Goods", "14,200,000"], ["Sea freight", "1,350,000"], ["Insurance", "240,000"], ["Duties and customs charges", "3,150,000"], ["Port handling", "620,000"], ["Road transport", "1,900,000"], ["Our coordination fee", "380,000"], ["Delivered cost", "21,840,000"]], figures: "Sample figures",
    freight: ["We book sea and air freight, then arrange the truck that meets it. For heavy equipment, we survey the route and the unloading point first.", "If goods are rejected or need repair, we bring them back."], truck: "A truck carrying a gold container on a laterite road",
    warehouse: "Your stock is counted on arrival and again whenever it leaves. Ask for the balance at any time.", stockHead: ["Item", "In", "Out", "Left"], stock: [["Shelving units", "120", "84", "36"], ["Fixing kits", "120", "90", "30"], ["Display lights", "400", "260", "140"]],
    procurement: "We collect offers from suppliers we have checked. You choose one, and we inspect the goods before the balance is paid.", offerHead: ["Supplier", "Price, XAF", "Delivery", "Inspection"], offers: [["Offer A", "4,920,000", "15 Jan", "Passed"], ["Offer B", "4,610,000", "29 Jan", "Passed"], ["Offer C", "4,380,000", "22 Jan", "Failed"]], stockNote: "Sample stock and offers",
    desk: ["For a monthly fee, our team books your transport and deals with your suppliers and customs papers.", "It suits companies that ship regularly but have no logistics staff. We start with a review of what you spend on transport and where shipments have gone wrong. After that you get a monthly report covering cost, late deliveries and open problems."],
    relief: "We buy, store and distribute relief supplies for NGOs and public programmes. Each handover is signed for, so donors can trace what was delivered and to whom.", reliefHead: ["Handover point", "Kits sent", "Kits received", "Signed by"], reliefRows: [["Site 1", "300", "300", "Site manager"], ["Site 2", "260", "260", "Nurse in charge"], ["Site 3", "240", "236", "Site manager"], ["Total", "800", "796", "4 kits under query"]], reliefNote: "Sample distribution record", reliefAlt: "Workers unloading boxes of relief supplies from a truck",
  },
  track: {
    title: "Track a shipment", intro: "Enter the shipment number from your quote or delivery papers. It starts with DNX.", loading: "Looking for your shipment", expected: "Expected", progress: "Progress", journey: "Journey so far", none: "No updates have been posted yet.",
    missing: "No shipment with that number", missingText: "Check it against your quote, or ask your coordinator.", held: "Held at", next: "Latest note", docs: "Sign in to see documents and costs.", to: "to",
    stages: ["Agreed", "Documents", "Customs", "On the road", "Delivered", "Signed off"],
    now: ["Job agreed", "Checking documents", "Going through customs", "On the road", "Delivered, waiting for a signature", "Delivered and signed for"],
  },
  quote: {
    title: "Request a quote", lede: "A coordinator will call you to check the details, then send a written quote.", service: "Service", shipment: "Shipment", you: "Your contact details",
    kinds: ["Customs clearance", "Freight and transport", "Warehousing", "Procurement", "Managed logistics desk", "Humanitarian logistics", "Shipment already held"],
    goods: "Goods and rough weight", goodsHint: "For example 2 generators, 4 tonnes", by: "Needed by", name: "Name and company", phone: "Phone or WhatsApp", send: "Send request", sending: "Sending",
    missing: "Add your name, a phone number, and where the goods are coming from and going to.", failed: "Your request was not sent.",
    received: "Request received", thanks: "Thank you, {name}. A coordinator will call you on {phone}.", ref: "Your reference is", ready: "Have your supplier invoice and packing list ready if you already have them.", another: "Send another request",
    summary: "Your request", rows: ["Service", "From", "To", "Goods", "Needed by"], empty: "Not given yet", price: "We do not show prices online because duties depend on how customs classifies the goods.",
  },
  about: {
    title: "About us", lede: "DECM Nexus Integrated Logistics and Consulting Ltd arranges customs clearance, transport, storage and procurement for businesses and aid programmes.", office: "Two people checking shipping papers at a desk",
    how: "How a job runs", steps: [["You approve a written quote", "It lists our fee separately from duties and transport."], ["One coordinator takes the job", "You get their direct number, and they stay with it until delivery."], ["The receiver signs", "We close the job after the goods have been counted."]],
    contact: "Contact", contactText: "For a new shipment, the quote form is the quickest way to reach a coordinator.",
  },
};

export type Copy = typeof en;

const fr: Copy = {
  nav: { services: "Services", routes: "Itinéraires", tracking: "Suivi", about: "À propos", signIn: "Connexion", quote: "Demander un devis", other: "English", menu: "Menu", close: "Fermer", main: "Navigation principale", home: "Accueil DECM Nexus" },
  foot: { track: "Suivre un envoi", portal: "Espace client", note: "Les déclarations en douane sont déposées par des commissionnaires agréés." },
  sample: "Exemple",
  meta: {
    home: ["DECM Nexus | Dédouanement et livraison", "Dédouanement et livraison par route depuis les ports de Douala et de Kribi vers Yaoundé, le Nord-Cameroun, le Tchad et la République centrafricaine."],
    services: ["Services | DECM Nexus", "Dédouanement, fret et transport routier, entreposage, achats, service logistique externalisé et logistique humanitaire."],
    tracking: ["Suivre un envoi | DECM Nexus", "Suivez un envoi DECM Nexus à partir de son numéro."],
    quote: ["Demander un devis | DECM Nexus", "Décrivez votre envoi. Un coordinateur vous appelle, puis vous adresse un devis écrit."],
    about: ["À propos et contact | DECM Nexus", "Comment DECM Nexus traite un dossier, et comment nous joindre."],
  },
  home: {
    title: "Nous dédouanons et livrons vos marchandises",
    lede: "Des ports de Douala et de Kribi vers Yaoundé, le Nord-Cameroun, le Tchad et la République centrafricaine.",
    art: "Un conteneur DECM Nexus descendu par une grue sur un camion, avec le mont Cameroun derrière le port",
    quick: "Accès rapide", track: "Suivi", getQuote: "Devis", held: "Envoi bloqué ?",
    number: "Numéro d’envoi", trackBtn: "Suivre l’envoi",
    from: "Départ", fromHint: "Port, ville ou fournisseur", to: "Destination", toHint: "Ville ou site", next: "Continuer",
    heldText: "Nous pouvons reprendre un envoi confié à un autre transitaire. Indiquez-nous où il est bloqué et gardez à portée de main le connaissement et tout avis de la douane.", heldBtn: "Nous transmettre les détails",
    routes: "Nos itinéraires", routesText: "Nous vous informons à chaque étape. Les cargaisons pour le nord et pour Bangui se séparent à Garoua-Boulaï, où les documents de transit sont de nouveau contrôlés. Schéma sans échelle.",
    map: "Schéma des itinéraires. De Douala et Kribi à Garoua-Boulaï par Edéa, Yaoundé et Bertoua, puis au nord vers N’Djamena ou à l’est vers Bangui", sea: "Atlantique", chad: "Tchad", car: "République centrafricaine",
    invoice: "Facture commerciale", packing: "Liste de colisage", papers: "BuildCore Projects, groupes électrogènes", crate: "Caisse", total: "Total", weight: "2 005 kg",
    papersTitle: "Les totaux concordent. La douane bloquerait quand même.", papers1: "Le poids des caisses 3 et 4 diffère d’un document à l’autre. Nous comparons vos documents ligne par ligne avant l’arrivée du navire, quand le fournisseur peut encore les corriger.", papers2: "Un commissionnaire agréé dépose ensuite la déclaration. Vous recevez la quittance.", papersLink: "Comment se passe le dédouanement", papersSample: "Documents fictifs",
    other: "Nos autres services", all: "Voir tous les services", dock: "Un chariot élévateur charge des caisses dans un conteneur",
    otherList: [["Fret et transport routier", "Conteneurs, palettes et engins lourds par mer, air ou route."], ["Entreposage", "Stockage et expédition vers vos sites."], ["Achats", "Nous trouvons les produits et les contrôlons avant le paiement du solde."], ["Service logistique externalisé", "Pour les entreprises sans équipe logistique. Facturé au mois."], ["Logistique humanitaire", "Secours livrés avec registres de distribution pour les bailleurs."]],
    proof: "Vous recevez une preuve de livraison signée", proofText: "Le destinataire compte les colis et signe sur le téléphone du chauffeur. La preuve est classée avec la facture et les documents de douane, pour votre comptabilité en cas d’audit.",
    record: "Bon de livraison", signed: "Signature du destinataire", signature: "Signature du destinataire",
    recordRows: [["Envoi", "DNX-2049"], ["Livré à", "Magasin du chantier, Bertoua"], ["Date", "Lun. 14 déc., 10 h 20"], ["Comptés", "36 colis sur 36"], ["Dommages", "Aucun"]],
  },
  services: {
    title: "Services", lede: "Le dédouanement et la livraison par route sont notre activité principale. Les quatre autres services peuvent s’ajouter au même envoi ou être commandés séparément.", nav: "Services sur cette page",
    names: ["Dédouanement", "Fret et transport routier", "Entreposage", "Achats", "Service logistique externalisé", "Logistique humanitaire"],
    customs: ["Nous traitons les déclarations d’importation, d’exportation et de transit. Avant votre achat, nous pouvons estimer le coût des marchandises rendues sur votre site.", "Les droits sont donnés à titre d’estimation jusqu’à la liquidation par la douane. Le dépôt est fait par des commissionnaires agréés."],
    landed: "Estimation du coût rendu, XAF", landedRows: [["Marchandises", "14 200 000"], ["Fret maritime", "1 350 000"], ["Assurance", "240 000"], ["Droits et frais de douane", "3 150 000"], ["Manutention portuaire", "620 000"], ["Transport routier", "1 900 000"], ["Nos honoraires", "380 000"], ["Coût rendu", "21 840 000"]], figures: "Chiffres fictifs",
    freight: ["Nous réservons le fret maritime ou aérien, puis le camion qui prend le relais. Pour les engins lourds, nous vérifions d’abord l’itinéraire et le point de déchargement.", "Si des marchandises sont refusées ou à réparer, nous les ramenons."], truck: "Un camion transporte un conteneur doré sur une piste en latérite",
    warehouse: "Votre stock est compté à l’arrivée, puis à chaque sortie. Vous pouvez demander le solde à tout moment.", stockHead: ["Article", "Entrées", "Sorties", "Solde"], stock: [["Rayonnages", "120", "84", "36"], ["Kits de fixation", "120", "90", "30"], ["Éclairages", "400", "260", "140"]],
    procurement: "Nous recueillons les offres de fournisseurs vérifiés. Vous choisissez, et nous contrôlons les produits avant le paiement du solde.", offerHead: ["Fournisseur", "Prix, XAF", "Livraison", "Contrôle"], offers: [["Offre A", "4 920 000", "15 janv.", "Conforme"], ["Offre B", "4 610 000", "29 janv.", "Conforme"], ["Offre C", "4 380 000", "22 janv.", "Refusé"]], stockNote: "Stocks et offres fictifs",
    desk: ["Pour un forfait mensuel, notre équipe réserve vos transports et suit vos fournisseurs et vos documents de douane.", "Ce service convient aux entreprises qui expédient régulièrement sans équipe logistique. Nous commençons par examiner vos dépenses de transport et les envois qui ont posé problème. Vous recevez ensuite un rapport mensuel sur les coûts, les retards et les points ouverts."],
    relief: "Nous achetons, stockons et distribuons des secours pour des ONG et des programmes publics. Chaque remise est signée : les bailleurs savent ce qui a été livré et à qui.", reliefHead: ["Point de remise", "Kits envoyés", "Kits reçus", "Signé par"], reliefRows: [["Site 1", "300", "300", "Responsable du site"], ["Site 2", "260", "260", "Infirmière-chef"], ["Site 3", "240", "236", "Responsable du site"], ["Total", "800", "796", "4 kits à vérifier"]], reliefNote: "Registre de distribution fictif", reliefAlt: "Des travailleurs déchargent des cartons de secours d’un camion",
  },
  track: {
    title: "Suivre un envoi", intro: "Saisissez le numéro d’envoi indiqué sur votre devis ou vos documents de livraison. Il commence par DNX.", loading: "Recherche de votre envoi", expected: "Prévu", progress: "Avancement", journey: "Étapes franchies", none: "Aucune information publiée pour le moment.",
    missing: "Aucun envoi avec ce numéro", missingText: "Vérifiez-le sur votre devis ou demandez à votre coordinateur.", held: "Bloqué :", next: "Dernière note", docs: "Connectez-vous pour voir les documents et les coûts.", to: "vers",
    stages: ["Accord", "Documents", "Douane", "Sur la route", "Livré", "Signé"],
    now: ["Dossier accepté", "Contrôle des documents", "En cours de dédouanement", "Sur la route", "Livré, en attente de signature", "Livré et signé"],
  },
  quote: {
    title: "Demander un devis", lede: "Un coordinateur vous appelle pour vérifier les détails, puis vous adresse un devis écrit.", service: "Service", shipment: "Envoi", you: "Vos coordonnées",
    kinds: ["Dédouanement", "Fret et transport", "Entreposage", "Achats", "Service logistique externalisé", "Logistique humanitaire", "Envoi déjà bloqué"],
    goods: "Marchandises et poids approximatif", goodsHint: "Par exemple 2 groupes électrogènes, 4 tonnes", by: "Date souhaitée", name: "Nom et entreprise", phone: "Téléphone ou WhatsApp", send: "Envoyer la demande", sending: "Envoi en cours",
    missing: "Indiquez votre nom, un numéro de téléphone, le lieu de départ et la destination.", failed: "Votre demande n’a pas été envoyée.",
    received: "Demande reçue", thanks: "Merci, {name}. Un coordinateur vous appellera au {phone}.", ref: "Votre référence est", ready: "Préparez la facture du fournisseur et la liste de colisage si vous les avez déjà.", another: "Envoyer une autre demande",
    summary: "Votre demande", rows: ["Service", "Départ", "Destination", "Marchandises", "Date souhaitée"], empty: "Non précisé", price: "Nous n’affichons pas de prix en ligne, car les droits dépendent du classement douanier des marchandises.",
  },
  about: {
    title: "À propos", lede: "DECM Nexus Integrated Logistics and Consulting Ltd organise le dédouanement, le transport, le stockage et les achats pour des entreprises et des programmes d’aide.", office: "Deux personnes vérifient des documents d’expédition à un bureau",
    how: "Le déroulement d’un dossier", steps: [["Vous validez un devis écrit", "Nos honoraires y figurent séparément des droits et du transport."], ["Un seul coordinateur suit le dossier", "Vous avez son numéro direct, et il reste votre interlocuteur jusqu’à la livraison."], ["Le destinataire signe", "Nous clôturons le dossier une fois les marchandises comptées."]],
    contact: "Contact", contactText: "Pour un nouvel envoi, le formulaire de devis est le moyen le plus rapide de joindre un coordinateur.",
  },
};

export const copy: Record<Lang, Copy> = { en, fr };
/** Service names are stored in English so staff see one list. */
export const serviceKeys = en.quote.kinds;
