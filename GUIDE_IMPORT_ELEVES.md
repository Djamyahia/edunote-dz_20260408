# Guide d'import en masse des élèves

Ce guide explique comment utiliser la fonctionnalité d'import en masse pour inscrire plusieurs élèves en une seule opération.

## Fonctionnalités

L'import en masse permet de :
- Créer plusieurs comptes élèves à la fois
- Créer automatiquement les comptes parents associés
- Assigner les élèves à leurs classes
- Générer automatiquement les identifiants et mots de passe
- Télécharger un rapport avec tous les identifiants créés

## Étapes d'utilisation

### 1. Télécharger le template

1. Connectez-vous en tant qu'administrateur
2. Allez dans la section "Élèves"
3. Cliquez sur le bouton "Import en masse"
4. Téléchargez le fichier template CSV

### 2. Remplir le fichier

Le fichier CSV contient les colonnes suivantes :

| Colonne | Obligatoire | Format | Exemple |
|---------|-------------|--------|---------|
| Prénom | ✅ Oui | Texte | Ahmed |
| Nom | ✅ Oui | Texte | Alami |
| Genre (M/F) | ✅ Oui | M ou F | M |
| Date de naissance | ❌ Non | AAAA-MM-JJ | 2010-05-15 |
| Téléphone élève | ❌ Non | Texte | 0612345678 |
| Adresse | ❌ Non | Texte | 123 Rue Hassan II, Casablanca |
| Classe | ❌ Non | Texte exact | 6ème A |
| Email parent | ✅ Oui | Email valide | parent.alami@example.com |
| Prénom parent | ❌ Non | Texte | Fatima |
| Nom parent | ❌ Non | Texte | Alami |
| Téléphone parent | ❌ Non | Texte | 0612345679 |

#### Points importants :

1. **Colonnes obligatoires** : Prénom, Nom, Genre, Email parent doivent être remplis

2. **Genre** : Doit être exactement "M" ou "F" (majuscule)

3. **Date de naissance** : Format strict AAAA-MM-JJ (exemple : 2010-05-15)

4. **Classe** : Le nom doit correspondre EXACTEMENT à une classe existante dans l'année scolaire active
   - Respectez les majuscules/minuscules
   - Respectez les espaces
   - Exemple : "6ème A" (et non "6eme a" ou "6ème  A")

5. **Email parent** :
   - Doit être un email valide
   - Si l'email existe déjà, le parent existant sera lié à l'élève
   - Si l'email n'existe pas, un nouveau compte parent sera créé

6. **Champs parent optionnels** :
   - Si vous ne renseignez pas le prénom/nom du parent, des valeurs par défaut seront utilisées
   - Exemple : "Parent de Alami"

### 3. Importer le fichier

1. Dans la modal d'import, cliquez sur "Cliquez pour sélectionner un fichier"
2. Sélectionnez votre fichier CSV complété
3. Cliquez sur "Importer les élèves"
4. Attendez la fin du traitement

### 4. Consulter les résultats

Après l'import, vous verrez :
- Le nombre d'élèves créés avec succès (en vert)
- Le nombre d'échecs (en rouge)
- Un tableau détaillé avec :
  - Le numéro de ligne
  - Le nom de l'élève
  - Le statut (succès/échec)
  - Les identifiants générés (username et mot de passe temporaire)
  - Les erreurs éventuelles

### 5. Télécharger le rapport

Cliquez sur "Télécharger les résultats (CSV)" pour obtenir un fichier contenant :
- Tous les élèves créés
- Leurs identifiants et mots de passe temporaires
- Les erreurs pour les lignes en échec

**⚠️ Important** : Conservez ce fichier en sécurité ! Il contient tous les identifiants et mots de passe.

## Gestion des comptes parents

### Parent existant

Si un parent avec le même email existe déjà dans le système :
- Le parent existant sera automatiquement lié au nouvel élève
- Aucun nouveau compte parent ne sera créé
- Le parent pourra voir le nouvel élève dans son compte

### Nouveau parent

Si l'email parent n'existe pas :
- Un nouveau compte parent sera créé automatiquement
- Un email de bienvenue sera envoyé (si configuré)
- Les identifiants du parent seront dans le rapport d'import

## Identifiants générés

### Pour les élèves

- **Format du username** : `prenom.nom.XXXX@ecole`
  - Exemple : `ahmed.alami.1234@ecole`
- **Mot de passe** : Généré automatiquement (8 caractères aléatoires)
- **Changement obligatoire** : À la première connexion

### Pour les parents

- **Username** : Leur adresse email
- **Mot de passe** : Généré automatiquement (8 caractères aléatoires)
- **Changement obligatoire** : À la première connexion

## Erreurs courantes

| Erreur | Cause | Solution |
|--------|-------|----------|
| "Classe non trouvée" | Le nom de classe ne correspond pas | Vérifiez l'orthographe exacte de la classe |
| "Email invalide" | Format d'email incorrect | Vérifiez le format de l'email parent |
| "Champ obligatoire manquant" | Colonne obligatoire vide | Remplissez toutes les colonnes obligatoires |
| "Date invalide" | Format de date incorrect | Utilisez le format AAAA-MM-JJ |
| "Genre invalide" | Valeur autre que M ou F | Utilisez uniquement M ou F |

## Conseils

1. **Testez d'abord** : Commencez par importer 2-3 élèves pour tester
2. **Sauvegardez** : Gardez une copie de votre fichier CSV original
3. **Vérifiez les classes** : Assurez-vous que toutes les classes existent avant l'import
4. **Préparez les communications** : Téléchargez le rapport immédiatement pour distribuer les identifiants
5. **Encodage** : Si vous avez des problèmes d'accents, assurez-vous que le fichier est en UTF-8

## Support

En cas de problème :
1. Vérifiez le message d'erreur dans le rapport
2. Corrigez les lignes en erreur dans votre fichier
3. Réimportez uniquement les lignes corrigées
4. Contactez le support technique si le problème persiste
