/* Deux langues. L'interface est écrite en français dans app.js ; ce fichier donne la version anglaise de chaque phrase.
   {} remplace un morceau qui change : un nombre, une date, un titre. Une phrase absente reste en français.
   Les cours, fiches et quiz anglais ne sont pas ici : ils viennent de contenu/programme.en.json, dans le dépôt privé. */
window.Langue = (() => {
  const TEXTES = {
    // en-tête et états
    'Cette semaine': 'This week', 'Mes formations': 'My programmes', 'Révision': 'Review', 'Lectures': 'Reading', 'Cours': 'Courses', 'Journal': 'Journal',
    'Clair': 'Light', 'Papier': 'Paper', 'Sombre': 'Dark', 'Apparence': 'Appearance', 'Langue': 'Language', 'Pages': 'Pages',
    'Lancer le chrono': 'Start the timer', 'Arrêter, {}': 'Stop, {}',
    'Enregistrement…': 'Saving…', 'Enregistré': 'Saved', 'Non enregistré': 'Not saved', 'Chargement…': 'Loading…', 'Chargement de ta progression…': 'Loading your progress…',
    'Synchronisation…': 'Syncing…', 'Synchronisé': 'Synced', 'Synchronisé à {}.': 'Synced at {}.', 'Gardé sur cet appareil': 'Kept on this device', 'Hors ligne': 'Offline', 'Hors ligne, gardé ici': 'Offline, kept here',
    'Des modifications attendent d\'être envoyées.': 'Some changes are waiting to be sent.',
    'L\'enregistrement a échoué. Garde cette page ouverte, copie ton texte et réessaie dans un instant.': 'Saving failed. Keep this page open, copy your text and try again in a moment.',
    'L\'enregistrement n\'est pas disponible dans cette vue. Tu peux lire et t\'entraîner, mais rien ne sera gardé. Ouvre le site depuis claude.ai, connecté à ton compte.': 'Saving is not available in this view. You can read and practise, but nothing will be kept. Open the site from claude.ai, signed in to your account.',
    'Ta progression met du temps à arriver. Vérifie ta connexion ; la page se mettra à jour toute seule.': 'Your progress is taking a while to arrive. Check your connection; the page will update by itself.',
    'La connexion à ta progression est coupée. Recharge la page pour continuer.': 'The connection to your progress was lost. Reload the page to continue.',
    'Ta progression n\'est pas encore chargée. Attends quelques secondes.': 'Your progress is not loaded yet. Wait a few seconds.',
    'La copie a été refusée par le navigateur. Sélectionne le texte à la main.': 'The browser refused the copy. Select the text by hand.',
    'Le chrono tournait depuis {}. J\'ai compté 5 h au plus ; corrige dans le Journal si besoin.': 'The timer had been running for {}. I counted 5 h at most; correct it in the Journal if needed.',
    'GitHub refuse le jeton : il a expiré ou il est mal copié.': 'GitHub rejects the token: it has expired or was not copied correctly.',
    'Le jeton n\'a pas le droit d\'écrire, ou GitHub demande de patienter.': 'The token is not allowed to write, or GitHub is asking you to wait.',
    'Dépôt introuvable avec ce jeton. Vérifie le nom, et que le jeton a accès à ce dépôt.': 'Repository not found with this token. Check the name, and that the token has access to this repository.',
    'Un fichier du dépôt est illisible. Reviens à sa version précédente sur GitHub.': 'A file in the repository cannot be read. Go back to its previous version on GitHub.',
    'GitHub ne répond pas. Vérifie ta connexion.': 'GitHub is not responding. Check your connection.',
    '{} Rien n\'est perdu : tes données sont gardées sur cet appareil.': '{} Nothing is lost: your data are kept on this device.',
    'Des modifications ne sont pas encore sur GitHub. Synchronise avant de déconnecter cet appareil.': 'Some changes are not on GitHub yet. Sync before disconnecting this device.',

    // accueil
    '{}, environ {}. {} séance terminée sur {}.': '{}, about {}. Sessions done: {} of {}.', '{}, environ {}. {} séances terminées sur {}.': '{}, about {}. Sessions done: {} of {}.',
    '{}. {} séance terminée sur {}.': '{}. Sessions done: {} of {}.', '{}. {} séances terminées sur {}.': '{}. Sessions done: {} of {}.',
    'Commencer la séance': 'Start the session', 'Reprendre la séance': 'Resume the session', 'Choisir une autre séance': 'Choose another session',
    'Toutes les séances sont terminées': 'All sessions are done', 'Ajoute une formation, ou reprends tes révisions.': 'Add a programme, or go back to your reviews.', 'Créer une formation': 'Create a programme',
    'Progression : un isolateur par séance': 'Progress: one insulator per session', '{}, terminée': '{}, done',
    'Temps cette semaine': 'Time this week', '{} sur {}': '{} out of {}', 'Objectif {}. Une semaine manquée ne décale rien : la séance t\'attend.': 'Goal: {}. Missing a week shifts nothing: the session is waiting for you.',
    'Questions à revoir': 'Questions to review', 'Compte une minute par question.': 'Allow one minute per question.', 'Les questions de tes quiz reviennent ici au bon moment.': 'Your quiz questions come back here at the right time.', 'Réviser maintenant': 'Review now', 'Voir la révision': 'See the review page',
    'Test de départ': 'Starting test', 'Tes réponses sont gardées.': 'Your answers are saved.', 'Reprendre le test': 'Resume the test', 'Fait le {}.': 'Taken on {}.', 'Voir le détail': 'See the details',
    '26 questions pour savoir ce qui est resté et ce qui est à reprendre. Aucune note à atteindre.': '26 questions to find out what has stayed and what needs work. No score to reach.', 'Faire le test': 'Take the test',
    'Pendant une séance, tu travailles sans IA': 'During a session, you work without AI',
    'Page blanche d\'abord': 'Blank page first', 'Écris ta tentative avant de voir la correction. Le site la garde cachée jusque-là.': 'Write your attempt before seeing the solution. The site keeps it hidden until then.',
    'Vingt minutes seul': 'Twenty minutes alone', 'Puis la documentation, puis un cours ou un collègue.': 'Then the documentation, then a course or a colleague.',
    'Retape le code': 'Retype the code', 'Aucun bouton pour copier, c\'est voulu. Taper oblige à lire.': 'No copy button, on purpose. Typing makes you read.',
    'Note tes usages': 'Log your use', 'Hors séance, chaque usage de l\'IA pour la thèse va dans le registre du Journal.': 'Outside sessions, every use of AI for the thesis goes into the register in the Journal.',
    'À lire ensuite': 'Read next', 'En retard :': 'Overdue:', 'À rendre le {} :': 'Due back on {}:', 'Voir toutes les lectures': 'See all reading',

    // formations
    'Des formations écrites pour ta thèse, à suivre dans l\'ordre ou non : rien n\'est verrouillé. Elles ne donnent pas de certificat. Pour cela, passe par la page': 'Programmes written for your thesis, to follow in order or not: nothing is locked. They do not give a certificate. For that, go to the page',
    '{} sur {} terminée, {} au total': '{} of {} done, {} in total', '{} sur {} terminées, {} au total': '{} of {} done, {} in total', '{} sur {} terminée': '{} of {} done', '{} sur {} terminées': '{} of {} done',
    'Supprimer cette formation': 'Delete this programme', 'terminée': 'done', 'prochaine': 'next', 'à survoler d\'après le test': 'skim, according to the test', 'à reprendre d\'après le test': 'work on it, according to the test',
    'Titre de la nouvelle séance': 'Title of the new session', 'Titre d\'une nouvelle séance': 'Title of a new session', 'Ajouter la séance': 'Add the session',
    'Donne-lui un nom et une séance par ligne. Tu pourras écrire tes notes dans chacune. Pour une formation complète, avec fiches, exercices et quiz, demande-la à Claude dans ton projet : il l\'ajoutera ici.': 'Give it a name and one session per line. You will be able to write notes in each one. For a full programme, with notes, exercises and quizzes, ask Claude in your project: it will be added here.',
    'Nom': 'Name', 'But': 'Goal', 'Séances, une par ligne': 'Sessions, one per line', 'Créer la formation': 'Create the programme', 'Des idées pour la suite de la thèse': 'Ideas for later in the thesis',

    // questions
    'Question {} sur {}': 'Question {} of {}', 'Question {} sur {}, {}': 'Question {} of {}, {}', 'Terminé': 'Done', '{} juste sur {}': '{} correct out of {}', '{} justes sur {}': '{} correct out of {}',
    'Ces questions reviennent demain :': 'These questions come back tomorrow:', 'Cette question revient demain :': 'This question comes back tomorrow:', 'Ces questions reviendront dans quelques jours, au moment où on commence à oublier.': 'These questions will come back in a few days, just as you start to forget.',
    'C\'est juste': 'Correct', 'Pas encore': 'Not quite', 'Question suivante': 'Next question', 'Voir le bilan': 'See the summary',

    // séance
    'Séance introuvable': 'Session not found', 'Voir mes formations': 'See my programmes', ', environ {}': ', about {}', 'environ {}': 'about {}', 'environ {}, en anglais': 'about {}, in English', 'en anglais': 'in English',
    'À la fin, tu sauras :': 'By the end, you will be able to:', 'Étapes de la séance': 'Session steps',
    'Rappel': 'Recall', 'L\'essentiel': 'Key points', 'Exercice': 'Exercise', 'Quiz': 'Quiz', 'Ta trace': 'Your notes',
    'Commence par ce que tu as déjà appris : {} question t\'attend.': 'Start with what you have already learned: {} question is waiting for you.', 'Commence par ce que tu as déjà appris : {} questions t\'attendent.': 'Start with what you have already learned: {} questions are waiting for you.', 'Réviser d\'abord': 'Review first',
    'Rien à réviser aujourd\'hui. Prends cinq minutes pour redire à voix haute ce que tu as retenu de la dernière séance.': 'Nothing to review today. Take five minutes to say out loud what you remember from the last session.',
    'L\'exemple': 'The example', 'Exemple de code': 'Code example', 'Lis-le, cache-le, puis retape-le de mémoire.': 'Read it, hide it, then retype it from memory.',
    'Ta tentative, sans IA': 'Your attempt, without AI', 'Voir la correction': 'See the solution', 'Cacher la correction': 'Hide the solution', 'Écris d\'abord ta tentative, même incomplète.': 'Write your attempt first, even if incomplete.',
    'Pour ta thèse.': 'For your thesis.', 'Ce que tu retiens, avec tes mots et sans regarder': 'What you remember, in your own words and without looking', 'Copier ma note pour Obsidian': 'Copy my note for Obsidian', 'Note copiée': 'Note copied',
    'Séance terminée le {}.': 'Session done on {}.', 'Séance terminée le {}, sans IA.': 'Session done on {}, without AI.', 'Rouvrir la séance': 'Reopen the session', 'J\'ai fait cette séance sans IA': 'I did this session without AI',
    'Retour': 'Back', 'Continuer : {}': 'Continue: {}', 'En faire ma prochaine séance': 'Make this my next session', 'Revenir à l\'accueil': 'Back to this week', 'Terminer la séance': 'Finish the session', 'Ma tentative': 'My attempt',

    // oral
    'À l\'oral, un peu chaque semaine': 'Speaking, a little every week', '{}, environ {}. {}': '{}, about {}. {}', 'Ouvrir la séance d\'oral': 'Open the speaking session', 'À suivre en parallèle des autres, une séance courte à la fois.': 'To follow alongside the others, one short session at a time.',
    'Ce que tu as entendu': 'What you heard', 'M\'enregistrer': 'Record myself', 'Arrêter': 'Stop', 'Recommencer l\'enregistrement': 'Record again', 'Durée visée : {} min': 'Target length: {} min',
    'Tu as lu {} mots en {}, soit {} mots par minute.': 'You read {} words in {}, that is {} words per minute.', 'Durée : {}. Compte les mots d\'une minute pour connaître ton débit.': 'Length: {}. Count the words in one minute to know your rate.',
    'L\'enregistrement reste sur cette page et disparaît quand tu la fermes.': 'The recording stays on this page and disappears when you close it.', 'Le micro n\'est pas accessible ici. Autorise-le dans le navigateur, ou utilise le dictaphone de ton téléphone.': 'The microphone is not available here. Allow it in the browser, or use your phone\'s voice recorder.',

    // révision et test
    'Rien à revoir aujourd\'hui': 'Nothing to review today', 'Ton paquet est vide. Il se remplit quand tu réponds au quiz d\'une séance.': 'Your deck is empty. It fills up when you answer a session quiz.',
    '{} question dans ton paquet, dont {} bien ancrée.': '{} question in your deck, {} of them well anchored.', '{} questions dans ton paquet, dont {} bien ancrée.': '{} questions in your deck, {} of them well anchored.', '{} questions dans ton paquet, dont {} bien ancrées.': '{} questions in your deck, {} of them well anchored.',
    '{} question dans ton paquet, dont {} bien ancrée. Prochain passage le {}.': '{} question in your deck, {} of them well anchored. Next review on {}.', '{} questions dans ton paquet, dont {} bien ancrée. Prochain passage le {}.': '{} questions in your deck, {} of them well anchored. Next review on {}.', '{} questions dans ton paquet, dont {} bien ancrées. Prochain passage le {}.': '{} questions in your deck, {} of them well anchored. Next review on {}.',
    'Continuer avec {} autre': 'Continue with {} more', 'Continuer avec {} autres': 'Continue with {} more', 'Ouvrir ma prochaine séance': 'Open my next session',
    '{} questions, une à la fois, sans rien chercher. Compte vingt minutes. Tu peux t\'arrêter et reprendre plus tard.': '{} questions, one at a time, without looking anything up. Allow twenty minutes. You can stop and come back later.',
    '« Je ne sais plus » est une bonne réponse : elle dit au programme où t\'aider. Les corrigés viendront avec les séances.': '"I no longer know" is a good answer: it tells the programme where to help you. The solutions come with the sessions.',
    'Commencer': 'Start', 'Je ne sais plus': 'I no longer know', 'Suivante': 'Next', 'Choisis une réponse pour continuer.': 'Choose an answer to continue.', 'Garder mon ancien résultat': 'Keep my previous result',
    '{} réponses sur {}': '{} answers out of {}', 'C\'est fini': 'All done', 'Il manque des réponses': 'Some answers are missing', 'Reviens aux questions sans réponse avant de voir ton résultat.': 'Go back to the unanswered questions before seeing your result.', 'Regarde maintenant ce qui est resté, formation par formation.': 'Now see what has stayed, programme by programme.',
    'Répondre à la question {}': 'Answer question {}', 'Voir mon résultat': 'See my result', '{} sur {} : voilà d\'où tu pars': '{} out of {}: this is where you start',
    'Test du {}. Une seule question par séance : c\'est une boussole, pas une note. Même « à survoler », garde l\'exercice.': 'Test taken on {}. Only one question per session: it is a compass, not a grade. Even when it says "skim", do the exercise.', 'Refaire le test': 'Take the test again', 'à survoler': 'skim', 'à reprendre': 'work on it',

    // cours
    'Des cours existants, choisis pour ton sujet. Ceux qui délivrent un certificat le disent, avec la condition à remplir.': 'Existing courses, chosen for your subject. The ones that give a certificate say so, with the condition to meet.',
    'Chercher': 'Search', 'Formation': 'Programme', 'Toutes': 'All', 'Afficher': 'Show', 'Tout': 'Everything', 'Avec certificat': 'With a certificate', 'En cours': 'In progress', 'Terminés': 'Done', 'Toute la thèse': 'Throughout the thesis',
    '{}, en français': '{}, in French', '{}, en anglais': '{}, in English', '{}, en anglais et en français': '{}, in English and in French', 'en français': 'in French',
    'Certificat': 'Certificate', 'Pas de certificat': 'No certificate', 'Pas de certificat annoncé': 'No certificate mentioned', 'Où j\'en suis': 'My progress', 'Pas commencé': 'Not started', 'Retirer de la liste': 'Remove from the list',
    'Aucun cours ne correspond. Efface un filtre, ou ajoute le cours plus bas.': 'No course matches. Clear a filter, or add the course below.',
    'Mes certificats': 'My certificates', 'Aucun certificat enregistré.': 'No certificate recorded.', 'Retirer': 'Remove', 'Ajouter un certificat': 'Add a certificate', 'Titre': 'Title', 'Délivré par': 'Issued by', 'Date': 'Date', 'Lien': 'Link', 'Enregistrer le certificat': 'Save the certificate',
    'Ajouter un cours': 'Add a course', 'Faire chercher des cours sur le web': 'Have courses searched for on the web', 'Claude cherche des cours sur ton thème et les propose ici. Tu ouvres chaque lien avant de l\'ajouter. C\'est la seule fonction du site qui utilise l\'IA.': 'Claude searches for courses on your topic and suggests them here. Open each link before adding it. This is the only feature of the site that uses AI.',
    'Thème': 'Topic', 'Par exemple : apprentissage par renforcement': 'For example: reinforcement learning', 'Chercher des cours': 'Search for courses', 'Recherche en cours, compte une minute…': 'Searching, allow a minute…',
    'Rien de solide sur ce thème. Essaie avec d\'autres mots.': 'Nothing solid on this topic. Try other words.', 'Limite d\'utilisation atteinte. Réessaie plus tard.': 'Usage limit reached. Try again later.', 'La recherche n\'est pas autorisée. Ajoute le cours à la main.': 'The search is not allowed. Add the course by hand.', 'La recherche n\'a pas abouti. Réessaie dans un instant.': 'The search did not work. Try again in a moment.',
    'Ajouter un cours à la main': 'Add a course by hand', 'Organisme ou auteur': 'Organisation or author', 'Français': 'French', 'Anglais': 'English', 'Certificat, si le cours en donne un': 'Certificate, if the course gives one', 'Pourquoi ce cours': 'Why this course', 'Ajouter le cours': 'Add the course', 'Ajouté': 'Added', 'Ajouté le {}': 'Added on {}',

    // lectures
    '{} lecture terminée. {}': '{} item read. {}', '{} lectures terminées. {}': '{} items read. {}', 'Un article par semaine suffit, lu en entier et résumé avec tes mots.': 'One paper a week is enough, read in full and summed up in your own words.',
    'Livres': 'Books', 'Articles': 'Papers', 'Trouvailles de l\'agent': 'Agent\'s finds', 'Trouvailles de l\'agent ({})': 'Agent\'s finds ({})',
    'Bibliothèques relevées dans le Sudoc le {}. Le catalogue dit qui possède le livre, pas s\'il est disponible ni prêté à l\'extérieur : appelle avant de te déplacer.': 'Libraries checked in the Sudoc catalogue on {}. The catalogue says who owns the book, not whether it is available or can be lent out: call before you go.',
    'Lire en trois passages.': 'Read in three passes.', 'D\'abord le titre, le résumé, les figures et la conclusion, en dix minutes. Ensuite le texte sans les preuves, en notant ce que tu ne comprends pas. Enfin, si l\'article compte pour toi, refais le raisonnement sur papier.': 'First the title, abstract, figures and conclusion, in ten minutes. Then the text without the proofs, noting what you do not understand. Finally, if the paper matters to you, work through the reasoning on paper.',
    'L\'agent cherche dans OpenAlex et arXiv, sans IA : il additionne des points selon tes mots clés et te montre lesquels. Dernier passage le {}.': 'The agent searches OpenAlex and arXiv, without AI: it adds up points based on your keywords and shows you which ones. Last run on {}.', 'L\'agent cherche dans OpenAlex et arXiv, sans IA : il additionne des points selon tes mots clés et te montre lesquels. Il n\'est pas encore passé.': 'The agent searches OpenAlex and arXiv, without AI: it adds up points based on your keywords and shows you which ones. It has not run yet.',
    'Lancer l\'agent maintenant': 'Run the agent now', 'Demande envoyée…': 'Request sent…', 'Agent lancé, reviens dans deux minutes': 'Agent started, come back in two minutes', 'Le jeton n\'a pas le droit « Actions »': 'The token lacks the "Actions" permission', 'Lancement impossible, essaie depuis GitHub': 'Could not start it, try from GitHub',
    'Cette veille ne fait pas partie de ta revue systématique. Un article ajouté au corpus depuis cette page se déclare comme « autre source ».': 'This watch is not part of your systematic review. A paper added to the corpus from this page must be declared as "other source".',
    'Aucune nouvelle proposition. L\'agent passe chaque lundi matin.': 'No new suggestions. The agent runs every Monday morning.', 'Proposé pour : {}': 'Suggested for: {}', 'Résumé': 'Abstract', 'Texte en accès libre': 'Open access text', 'Garder': 'Keep', 'Écarter': 'Dismiss', 'Trouvé par l\'agent le {}.': 'Found by the agent on {}.', 'Livre, {}': 'Book, {}',
    'Modèles de substitution': 'Surrogate models', 'Optimisation et apprentissage': 'Optimisation and learning', 'Scénarios génératifs': 'Generative scenarios', 'Données rares en Afrique': 'Scarce data in Africa', 'Modélisation de long terme': 'Long-term modelling', 'Modélisation énergétique': 'Energy modelling', 'Apprentissage profond': 'Deep learning',
    'Mes notes de lecture': 'My reading notes', 'Ce que j\'en retiens, avec mes mots': 'What I take from it, in my own words', 'Copier la fiche pour Obsidian': 'Copy the note for Obsidian', 'Fiche copiée': 'Note copied',
    'Version gratuite en ligne': 'Free online version', 'À emprunter près de toi': 'Borrow it near you', 'Pas à proximité': 'Not nearby', '{} bibliothèque l\'a en France. Demande un prêt entre bibliothèques.': '{} library in France has it. Ask for an interlibrary loan.', '{} bibliothèques l\'ont en France. Demande un prêt entre bibliothèques.': '{} libraries in France have it. Ask for an interlibrary loan.', 'Voir la notice du Sudoc': 'See the Sudoc record',
    'À lire': 'To read', 'Emprunté': 'Borrowed', 'Lu': 'Read', 'À rendre le': 'Due back on', 'Déjà dans le corpus de ton article': 'Already in your paper\'s corpus', 'Rien pour cette formation.': 'Nothing for this programme.',
    'Ajouter une lecture': 'Add something to read', 'Type': 'Type', 'Article': 'Paper', 'Livre': 'Book', 'Auteurs': 'Authors', 'Année': 'Year', 'Pourquoi le lire': 'Why read it', 'Ajouter la lecture': 'Add it',

    // journal
    'Tes huit dernières semaines, avec l\'objectif de {}.': 'Your last eight weeks, with a goal of {}.', 'Minutes à ajouter': 'Minutes to add', 'Jour': 'Day', 'Ajouter ce temps': 'Add this time', 'Objectif par semaine': 'Weekly goal',
    'Registre d\'usage de l\'IA': 'AI use register', 'Pour tout ce qui touche à la thèse, hors séances. Quatre informations suffisent, et ta déclaration de fin de thèse sera presque écrite.': 'For everything related to the thesis, outside sessions. Four pieces of information are enough, and your end-of-thesis statement will almost be written.',
    'Outil': 'Tool', 'Ce que je lui ai demandé': 'What I asked it', 'Ce que j\'ai vérifié ou refait moi-même': 'What I checked or redid myself', 'Je sais expliquer le résultat sans l\'outil': 'I can explain the result without the tool', 'Ajouter au registre': 'Add to the register', 'Copier tout le registre': 'Copy the whole register', 'Registre copié': 'Register copied',
    'Vérifié : {}': 'Checked: {}', '{}, à réexpliquer': '{}, to explain again', 'Supprimer': 'Delete', 'Confirmer la suppression': 'Confirm deletion', 'Le registre est vide. Commence par les usages dont tu te souviens.': 'The register is empty. Start with the uses you remember.',
    'Cet appareil': 'This device', 'Relié à': 'Connected to', 'Synchroniser maintenant': 'Sync now', 'Changer le jeton': 'Change the token', 'Déconnecter et effacer cet appareil': 'Disconnect and erase this device',
    '. Synchronisé à {}.': '. Synced at {}.', '. Des modifications attendent d\'être envoyées.': '. Some changes are waiting to be sent.',
    'Séances et notes': 'Sessions and notes', '{}, sans IA': '{}, without AI', 'en cours': 'in progress', 'Tes notes de séance s\'afficheront ici.': 'Your session notes will appear here.',

    // premier lancement
    'Atelier de thèse': 'Atelier de thèse', 'L\'app est vide tant qu\'elle n\'est pas reliée à ton dépôt privé. Tu le fais une fois par appareil.': 'The app is empty until it is connected to your private repository. You do this once per device.',
    'Relier cet appareil': 'Connect this device', 'Ouvre': 'Open', 'la page de création d\'un jeton GitHub': 'the page to create a GitHub token',
    'Dans « Repository access », choisis « Only select repositories », puis ton dépôt de données.': 'Under "Repository access", choose "Only select repositories", then your data repository.',
    'Dans « Permissions », donne « Read and write » à': 'Under "Permissions", give "Read and write" to', '. Donne-le aussi à': '. Give it to', 'si tu veux lancer l\'agent depuis l\'app.': 'too if you want to run the agent from the app.',
    'Crée le jeton, copie-le et colle-le ici.': 'Create the token, copy it and paste it here.', 'Dépôt': 'Repository', 'ton-pseudo/atelier-donnees': 'your-username/atelier-donnees', 'Jeton': 'Token', 'Relier': 'Connect', 'Vérification…': 'Checking…',
    'Le jeton reste sur cet appareil et n\'est envoyé qu\'à GitHub. Ne relie pas un ordinateur partagé.': 'The token stays on this device and is only sent to GitHub. Do not connect a shared computer.',
    'Ce dépôt est public : tes notes seraient visibles de tous. Rends-le privé sur GitHub, puis réessaie.': 'This repository is public: everyone could see your notes. Make it private on GitHub, then try again.',
  };

  let code = 'en';                                  // l'anglais d'abord : c'est la langue dans laquelle ces notions ont été apprises
  try { code = localStorage.getItem('atelier-langue') || 'en'; } catch (e) { /* stockage refusé : on garde le choix par défaut */ }

  // les phrases à trous deviennent des expressions régulières, la plus précise d'abord
  const trous = Object.entries(TEXTES).filter(([f]) => f.includes('{}')).sort((a, b) => b[0].length - a[0].length)
    .map(([f, a]) => [new RegExp('^' + f.split('{}').map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$'), a]);

  function tr(texte) {
    if (code !== 'en' || !texte) return texte;
    const net = texte.replace(/\s+/g, ' ').trim();
    let en = Object.hasOwn(TEXTES, net) ? TEXTES[net] : null;
    if (en === null) for (const [motif, a] of trous) {
      const m = net.match(motif); if (!m) continue;
      let i = 0; en = a.replace(/\{\}/g, () => { const x = m[++i]; return Object.hasOwn(TEXTES, x) ? TEXTES[x] : x; }); break;
    }
    return en === null ? texte : texte.match(/^\s*/)[0] + en + texte.match(/\s*$/)[0];
  }

  // Traduit tout ce qui se lit dans un morceau de page. Le code et les textes écrits par l'utilisateur ne sont jamais touchés.
  function traduis(racine) {
    if (code !== 'en' || !racine) return;
    const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) if (!n.parentElement.closest('pre,textarea,script,style,[data-perso]')) { const t = tr(n.data); if (t !== n.data) n.data = t; }
    for (const a of ['aria-label', 'title', 'placeholder']) racine.querySelectorAll('[' + a + ']').forEach((e) => e.setAttribute(a, tr(e.getAttribute(a))));
  }

  return {
    tr, traduis,
    get code() { return code; },
    get pays() { return code === 'en' ? 'en-GB' : 'fr-FR'; },   // pour les dates
    choisir(c) { code = c === 'fr' ? 'fr' : 'en'; document.documentElement.lang = code; try { localStorage.setItem('atelier-langue', code); } catch (e) { /* le choix vaudra pour cette visite */ } },
  };
})();
document.documentElement.lang = window.Langue.code;
