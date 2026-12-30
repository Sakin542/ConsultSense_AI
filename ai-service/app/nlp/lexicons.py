"""Word lists for English, Bengali and romanised Bengali ("Banglish").

English entries are lemmas. Bengali entries are stems: a token matches when it
starts with the stem, because Bengali marks case and tense with suffixes.
"""

POSITIVE = {"good", "great", "excellent", "love", "like", "support", "agree", "happy", "helpful", "improve", "improvement", "benefit", "fair", "safe", "clean", "affordable", "accessible", "appreciate", "thank", "efficient", "reliable", "useful", "welcome", "better", "best", "glad", "effective", "hope", "hopeful", "transparent", "positive", "wonderful", "amazing", "comfortable", "convenient", "easy", "fast", "satisfied", "perfect", "enjoy", "bhalo", "valo", "sundor", "dhonnobad", "khushi", "upokari"}
NEGATIVE = {"bad", "poor", "terrible", "worst", "worse", "hate", "oppose", "disagree", "unfair", "unsafe", "dangerous", "dirty", "expensive", "costly", "corrupt", "corruption", "delay", "crowded", "broken", "fail", "failure", "problem", "difficult", "hard", "worried", "worry", "afraid", "fear", "angry", "sad", "frustrated", "disappointed", "disappointing", "useless", "waste", "risk", "unacceptable", "burden", "inaccessible", "pollution", "polluted", "harassment", "suffer", "lack", "shortage", "slow", "unreliable", "complain", "complaint", "ignore", "unaffordable", "overcrowded", "reject", "damage", "harm", "unclear", "confusing", "horrible", "awful", "pathetic", "kharap", "kosto", "somossa", "durniti", "bipod", "baje"}
POSITIVE_BN = ["ভালো", "ভাল", "সুন্দর", "চমৎকার", "সমর্থন", "উপকার", "উপকৃত", "উন্নত", "উন্নয়ন", "ধন্যবাদ", "খুশি", "নিরাপদ", "সাশ্রয়ী", "পরিষ্কার", "সন্তুষ্ট", "আশাবাদী", "সুবিধা", "সহজ", "প্রশংসনীয়", "ন্যায্য", "স্বচ্ছ", "দারুণ"]
NEGATIVE_BN = ["খারাপ", "অন্যায়", "সমস্যা", "দুর্নীতি", "ভয়", "বিপদ", "বিপজ্জনক", "কষ্ট", "ব্যয়বহুল", "দূষণ", "দুর্ভোগ", "বিরোধিতা", "ক্ষতি", "নোংরা", "দেরি", "হয়রানি", "অনিরাপদ", "অসন্তুষ্ট", "হতাশ", "রাগ", "ক্ষুব্ধ", "ব্যর্থ", "অপচয়", "ভিড়", "ঝুঁকি", "উদ্বিগ্ন", "দুঃখ", "অভাব", "যানজট", "ভোগান্তি"]

NEGATORS = {"not", "no", "never", "without", "hardly", "cannot", "can't", "don't", "doesn't", "isn't", "won't", "wasn't", "aren't", "didn't", "na", "nai"}
# In Bengali the negator follows the word it negates: "ভালো না".
NEGATORS_BN = {"না", "নয়", "নেই", "নাই", "নি", "না।"}
CONTRAST = {"but", "however", "although", "though", "yet", "kintu", "কিন্তু", "তবে", "যদিও"}

BANGLISH = {"ami", "amra", "amader", "tumi", "apni", "bhalo", "valo", "kharap", "na", "nai", "ache", "achhe", "kintu", "ebong", "khub", "onek", "kosto", "dorkar", "chai", "hobe", "hoy", "korte", "kore", "bhara", "vara", "rasta", "jonno", "manush", "sorkar", "taka", "beshi", "kom", "keno", "kobe", "kothay", "somossa", "durniti"}

STOPWORDS = {"a", "an", "the", "and", "or", "but", "if", "then", "so", "to", "of", "in", "on", "at", "for", "with", "by", "from", "is", "are", "was", "were", "be", "been", "being", "it", "this", "that", "these", "those", "i", "we", "you", "they", "he", "she", "our", "your", "their", "my", "me", "us", "them", "as", "not", "no", "do", "does", "did", "have", "has", "had", "will", "would", "should", "could", "can", "may", "might", "must", "very", "more", "most", "also", "just", "than", "there", "here", "what", "which", "who", "how", "why", "when", "where", "about", "into", "over", "under", "all", "any", "some", "its", "please", "need", "make", "much", "many", "such", "only", "other", "one", "two", "get", "go", "every", "each", "still", "even", "because", "while", "during", "after", "before", "until", "through", "between", "own", "same", "too", "up", "down", "out", "off", "again", "further", "once", "people", "think", "want", "say", "know", "let", "new", "use", "take", "give", "come", "ami", "amra", "na", "ache", "kintu", "ebong", "khub", "onek", "jonno", "hobe"}
STOPWORDS_BN = {"এবং", "ও", "কিন্তু", "তবে", "এই", "সেই", "এটা", "এটি", "সেটা", "আমি", "আমরা", "আমাদের", "আমার", "তুমি", "আপনি", "আপনার", "তারা", "তাদের", "সে", "তিনি", "না", "নয়", "নেই", "হয়", "হবে", "হচ্ছে", "হয়েছে", "করা", "করে", "করতে", "করি", "করুন", "করেছে", "জন্য", "থেকে", "সাথে", "সঙ্গে", "মধ্যে", "উপর", "পর", "আগে", "কি", "কী", "কে", "কেন", "কবে", "কোথায়", "কিভাবে", "যে", "যা", "যদি", "তাহলে", "অনেক", "খুব", "আরও", "আর", "একটি", "একটা", "এক", "সব", "সকল", "কোনো", "কিছু", "হলে", "ছিল", "আছে", "থাকে", "মতো", "দিয়ে", "পর্যন্ত", "প্রতি", "চাই", "উচিত", "দরকার"}

EMOTIONS = {
    "joy": ("happy love wonderful amazing great glad excited khushi", "খুশি আনন্দ দারুণ চমৎকার"),
    "anger": ("angry outrageous unacceptable corrupt corruption shame hate disgust pathetic", "রাগ ক্ষুব্ধ অন্যায় দুর্নীতি"),
    "sadness": ("sad unfortunately loss suffer cry grief kosto", "দুঃখ কষ্ট কান্না"),
    "fear": ("afraid fear worried worry unsafe dangerous risk scared danger bipod", "ভয় বিপদ ঝুঁকি উদ্বিগ্ন অনিরাপদ বিপজ্জনক"),
    "surprise": ("surprised unexpected suddenly wow shocked", "অবাক হঠাৎ আশ্চর্য"),
    "frustration": ("frustrated again still delay waste always tired crowded overcrowded slow broken", "বিরক্ত দেরি ভোগান্তি দুর্ভোগ ভিড় যানজট হয়রানি"),
    "satisfaction": ("satisfied appreciate thank helpful efficient good support benefit bhalo valo dhonnobad", "সন্তুষ্ট ধন্যবাদ উপকার ভালো সমর্থন"),
    "disappointment": ("disappointed disappointing expected fail failure worse poor promise", "হতাশ ব্যর্থ"),
}

# Topic taxonomy: name -> (English lemmas, Bengali stems). Also used as aspects.
TOPICS = {
    "Cost & Affordability": (
        "cost price fare fee expensive cheap affordable unaffordable tax budget money pay rent subsidy concession taka bhara vara",
        "ভাড়া খরচ দাম মূল্য টাকা ব্যয় সাশ্রয়ী ট্যাক্স ভর্তুকি",
    ),
    "Service Quality": (
        "service quality staff reliable unreliable efficient delay slow frequency schedule queue crowded overcrowded maintenance",
        "সেবা মান দেরি সার্ভিস কর্মচারী রক্ষণাবেক্ষণ ভিড়",
    ),
    "Accessibility": (
        "access accessible inaccessible wheelchair disabled disability elderly ramp lift senior",
        "প্রতিবন্ধী হুইলচেয়ার প্রবীণ বয়স্ক প্রবেশগম্য",
    ),
    "Safety": (
        "safe safety unsafe dangerous security accident harassment crime police danger bipod",
        "নিরাপ নিরাপত্তা অনিরাপদ দুর্ঘটনা বিপদ বিপজ্জনক হয়রানি",
    ),
    "Environment": (
        "environment green pollution polluted tree climate clean air river park waste recycling garbage noise",
        "পরিবেশ দূষণ গাছ গাছপালা নদী পার্ক বর্জ্য জলবায়ু বাতাস ময়লা",
    ),
    "Privacy & Data": ("privacy data consent personal surveillance record digital hack leak", "গোপনীয়তা তথ্য সম্মতি ডিজিটাল"),
    "Health": ("health hospital doctor clinic medicine patient nurse vaccine treatment", "স্বাস্থ্য হাসপাতাল ডাক্তার চিকিৎসা ওষুধ রোগী ক্লিনিক"),
    "Education": ("school student teacher education meal university training skill library", "স্কুল শিক্ষার্থী শিক্ষক শিক্ষা ছাত্র প্রশিক্ষণ বিদ্যালয়"),
    "Transport": ("bus metro train road traffic route station commuter launch ferry rickshaw transport rasta", "বাস মেট্রো রাস্তা যানজট পরিবহন সড়ক লঞ্চ ট্রেন"),
    "Housing & Land": ("house housing apartment tenant landlord slum land home", "বাসা আবাসন জমি ভূমি বস্তি বাড়ি"),
    "Governance": (
        "government policy corruption corrupt transparent transparency accountable bribe official implementation law sorkar durniti",
        "সরকার নীতি দুর্নীতি স্বচ্ছ জবাবদিহি ঘুষ আইন বাস্তবায়ন",
    ),
    "Disaster & Climate Resilience": ("flood cyclone shelter embankment disaster warning storm erosion", "বন্যা ঘূর্ণিঝড় আশ্রয় বাঁধ দুর্যোগ ভাঙন"),
    "Employment": ("job employment income salary worker business farmer wage", "চাকরি আয় বেতন শ্রমিক ব্যবসা কৃষক"),
}

CONCERN_TYPES = {
    "Cost & Affordability": "cost",
    "Accessibility": "accessibility",
    "Service Quality": "service",
    "Governance": "policy",
    "Transport": "service",
    "Safety": "safety",
}
IMPLEMENTATION_TERMS = {"implementation", "implement", "enforce", "enforcement", "maintenance", "deadline", "schedule", "rollout", "delay"}
URGENT_TERMS = {"urgent", "urgently", "immediately", "emergency", "death", "die", "killed", "dying", "suicide", "fire", "attack", "asap", "life-threatening"}
URGENT_BN = ["জরুরি", "মৃত্যু", "মারা", "এখনই", "অবিলম্বে", "আগুন"]

LOCATIONS = {
    "dhaka": "Dhaka", "chattogram": "Chattogram", "chittagong": "Chattogram", "khulna": "Khulna", "rajshahi": "Rajshahi",
    "sylhet": "Sylhet", "barishal": "Barishal", "barisal": "Barishal", "rangpur": "Rangpur", "mymensingh": "Mymensingh",
    "cumilla": "Cumilla", "comilla": "Cumilla", "gazipur": "Gazipur", "narayanganj": "Narayanganj", "bogura": "Bogura",
    "jashore": "Jashore", "cox's bazar": "Cox's Bazar", "mirpur": "Mirpur", "uttara": "Uttara", "gulshan": "Gulshan",
    "dhanmondi": "Dhanmondi", "mohammadpur": "Mohammadpur", "bangladesh": "Bangladesh", "buriganga": "Buriganga",
    "ঢাকা": "Dhaka", "চট্টগ্রাম": "Chattogram", "খুলনা": "Khulna", "রাজশাহী": "Rajshahi", "সিলেট": "Sylhet",
    "বরিশাল": "Barishal", "রংপুর": "Rangpur", "ময়মনসিংহ": "Mymensingh", "কুমিল্লা": "Cumilla", "গাজীপুর": "Gazipur",
    "নারায়ণগঞ্জ": "Narayanganj", "মিরপুর": "Mirpur", "উত্তরা": "Uttara", "বাংলাদেশ": "Bangladesh",
}

SPAM_PATTERNS = [
    r"https?://\S+", r"\bwww\.\S+", (r"\b(buy now|click here|earn money|free offer|limited offer|promo code|whatsapp me|"
    r"subscribe|casino|loan approval|work from home)\b"),
]
# Kept short on purpose: a match flags the comment for a person, it never hides it.
TOXIC = {"idiot", "stupid", "moron", "bastard", "bloody", "fool", "scum", "shit", "fuck", "fucking", "bitch", "kutta", "shala", "haramjada"}
TOXIC_BN = ["কুত্তা", "হারামজাদা", "শালা", "বেজন্মা", "গাধা"]
THREAT_PATTERNS = [
    r"\b(kill|beat|burn|attack|hang)\s+(you|him|her|them|the\s+\w+)\b",
    r"(মেরে ফেল|খুন কর|পুড়িয়ে দে)",
]
