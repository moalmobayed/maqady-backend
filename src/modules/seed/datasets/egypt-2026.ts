import type { SeedDataset, SeedMovie, SeedPerson, SeedShowtimeSlot, SeedTheater } from '../types';

/**
 * Real Egyptian cinema, as it stood on 2026-10-29: the Egyptian films of 2026 now playing and
 * coming soon, the people credited on them, and four Cairo and Giza cinemas with the showtimes
 * they ran that day (repeated daily by the seed). Trimmed to keep a seed run short: each cinema
 * keeps its first 4 halls and their showtimes (five of them moved to Red Flag and Shish Doo, which
 * played only in the dropped halls), and each film credits its directors and first 4 actors. Generated from elCinema.com (films, people,
 * cinemas, showtimes, posters, stills and photos), YouTube (the official trailers, checked by
 * hand) and, for two runtimes and two release dates, The Numbers, Arabic Wikipedia and the
 * Egyptian press. Each movie's `_notes` says where its runtime and release date come from:
 * most runtimes are not published, so they are ESTIMATED from the real schedules, and the
 * coming-soon ones are PLACEHOLDERS. Facilities are by venue type; birth dates are not
 * published. Pictures are downloaded from their sources when the seed runs. For staging and
 * demos: the posters, photos and trailers belong to their owners.
 *
 * Added for #29, each with its source in a comment beside it, and left empty where no public
 * source confirms a value: the elCinema user rating of each Now showing film (the Coming soon ones
 * have rating disabled); the Egypt Post postal code of three cinemas (as listed by egpostal.com);
 * the prayer room of VOX Mall of Egypt (the mall's own facilities page); the hall formats of the
 * two VOX cinemas, from the experience elCinema gives each showtime (MAX, Gold, VIP), so their
 * showtimes are packed into halls by experience; and gallery photos of City Stars and Cosmos from
 * Wikimedia Commons under CC BY-SA, credited in each caption. No screen size, no WhatsApp number
 * and no other prayer room is published, so none is given.
 */

export const EGYPT_2026_THEATERS: readonly SeedTheater[] = [
  {
    name: 'VOX City Centre Almaza',
    address: 'Sheraton Al Matar, Qism El-Nozha',
    district: 'Heliopolis',
    city: 'Cairo',
    // Postal code: Egypt Post, Rawdat Sheraton office behind the Sheraton Airport, Nozha
    // (egpostal.com, the Egypt Post office list).
    postalCode: '11799',
    // WhatsApp: the cinema publishes none of its own.
    whatsapp: null,
    latitude: 30.081776,
    longitude: 31.366548,
    transitInfo: null,
    parkingInfo: null,
    email: null,
    showContactsPublic: true,
    phones: [],
    facilities: ['food_court', 'cafe_bar', 'free_parking', 'wheelchair_access'],
    hours: [
      { weekday: 1, closed: false, opens: '12:00', closes: '02:00' },
      { weekday: 2, closed: false, opens: '12:00', closes: '02:00' },
      { weekday: 3, closed: false, opens: '12:00', closes: '02:00' },
      { weekday: 4, closed: false, opens: '12:00', closes: '02:00' },
      { weekday: 5, closed: false, opens: '12:00', closes: '02:00' },
      { weekday: 6, closed: false, opens: '12:00', closes: '02:00' },
      { weekday: 7, closed: false, opens: '12:00', closes: '02:00' },
    ],
    specialDate: null,
    gallery: [],
    publish: true,
    colour: '#3d4451',
    coverUrl:
      'https://media0106.elcinema.com/uploads/1f840e1de7f874b23bede5a8799e4d694e07898b4692261af903ecc473e0bd14.jpg',
    prices: {
      front: { amount: 18000, currency: 'EGP' },
      middle: { amount: 18000, currency: 'EGP' },
      back: { amount: 18000, currency: 'EGP' },
    },
    // Halls by experience: elCinema's schedule gives each showtime's experience (MAX, Gold, Kids,
    // Standard): MAX is `max`, Gold `vip`. One MAX screen and three Gold shows at once (VOX opening
    // release, 2019). No public source gives a screen size.
    halls: [
      { name: 'Hall 1', format: 'max' },
      { name: 'Hall 2', format: 'vip' },
      { name: 'Hall 3', format: 'vip' },
      { name: 'Hall 4', format: 'vip' },
    ],
  },
  {
    name: 'City Stars Cinema',
    address: 'Omar Ibn El-Khattab St., City Stars Mall, 5th Floor',
    district: 'Nasr City',
    city: 'Cairo',
    // Postal code: Egypt Post, Nasr City office (egpostal.com, the Egypt Post office list).
    postalCode: '11765',
    // WhatsApp: the cinema publishes none of its own.
    whatsapp: null,
    latitude: 30.073669,
    longitude: 31.346247,
    transitInfo: null,
    parkingInfo: null,
    email: null,
    showContactsPublic: true,
    phones: [
      { label: 'Main line', number: '+20224802014' },
      { label: 'Second line', number: '+20224802015' },
    ],
    facilities: ['food_court', 'cafe_bar', 'free_parking', 'wheelchair_access'],
    hours: [
      { weekday: 1, closed: false, opens: '09:30', closes: '03:30' },
      { weekday: 2, closed: false, opens: '09:30', closes: '03:30' },
      { weekday: 3, closed: false, opens: '09:30', closes: '03:30' },
      { weekday: 4, closed: false, opens: '09:30', closes: '03:30' },
      { weekday: 5, closed: false, opens: '09:30', closes: '03:30' },
      { weekday: 6, closed: false, opens: '09:30', closes: '03:30' },
      { weekday: 7, closed: false, opens: '09:30', closes: '03:30' },
    ],
    specialDate: null,
    // Gallery: Wikimedia Commons files "City stars 020/021/022.jpg" and "Citystars Shopping Mall,
    // Heliopolis.jpg", free licences, credited in each caption.
    gallery: [
      {
        caption:
          'Citystars mall: the atrium. Photo: Salehmetwaly, CC BY-SA 3.0, via Wikimedia Commons, cropped',
        url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/City_stars_020.jpg/1920px-City_stars_020.jpg',
      },
      {
        caption:
          'Citystars mall: the glass roof. Photo: Salehmetwaly, CC BY-SA 3.0, via Wikimedia Commons, cropped',
        url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/df/City_stars_021.jpg/1920px-City_stars_021.jpg',
      },
      {
        caption:
          'Citystars mall: the spiral stairs. Photo: Salehmetwaly, CC BY-SA 3.0, via Wikimedia Commons, cropped',
        url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/City_stars_022.jpg/1920px-City_stars_022.jpg',
      },
      {
        caption:
          'Citystars mall, Heliopolis. Photo: LittleT889, CC BY-SA 4.0, via Wikimedia Commons, cropped',
        url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Citystars_Shopping_Mall%2C_Heliopolis.jpg/1920px-Citystars_Shopping_Mall%2C_Heliopolis.jpg',
      },
    ],
    publish: true,
    colour: '#3d4451',
    coverUrl: null,
    prices: {
      front: { amount: 18000, currency: 'EGP' },
      middle: { amount: 18000, currency: 'EGP' },
      back: { amount: 18000, currency: 'EGP' },
    },
    halls: ['Hall 1', 'Hall 2', 'Hall 3', 'Hall 4'],
  },
  {
    name: 'Cosmos Cinema',
    address: '12 Emad El Din St., Downtown',
    district: 'Downtown',
    city: 'Cairo',
    // Postal code: Egypt Post, Azbakeya office (egpostal.com, the Egypt Post office list).
    postalCode: '11669',
    // WhatsApp: the cinema publishes none of its own.
    whatsapp: null,
    latitude: 30.056617,
    longitude: 31.244278,
    transitInfo: null,
    parkingInfo: null,
    email: null,
    showContactsPublic: true,
    phones: [{ label: 'Main line', number: '+20225742177' }],
    facilities: ['cafe_bar', 'street_parking'],
    hours: [
      { weekday: 1, closed: false, opens: '09:30', closes: '03:00' },
      { weekday: 2, closed: false, opens: '09:30', closes: '03:00' },
      { weekday: 3, closed: false, opens: '09:30', closes: '03:00' },
      { weekday: 4, closed: false, opens: '09:30', closes: '03:00' },
      { weekday: 5, closed: false, opens: '09:30', closes: '03:00' },
      { weekday: 6, closed: false, opens: '09:30', closes: '03:00' },
      { weekday: 7, closed: false, opens: '09:30', closes: '03:00' },
    ],
    specialDate: null,
    // Gallery: Wikimedia Commons files "Cosmos Cinema in Cairo 01/02.jpg", free licences, credited
    // in each caption.
    gallery: [
      {
        caption:
          'Cosmos Cinema on Emad El Din St. Photo: Marsupium, CC BY-SA 4.0, via Wikimedia Commons, cropped',
        url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e5/Cosmos_Cinema_in_Cairo_01.jpg/1920px-Cosmos_Cinema_in_Cairo_01.jpg',
      },
      {
        caption:
          'The Cosmos Cinema building. Photo: Marsupium, CC BY-SA 4.0, via Wikimedia Commons, cropped',
        url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Cosmos_Cinema_in_Cairo_02.jpg/1920px-Cosmos_Cinema_in_Cairo_02.jpg',
      },
    ],
    publish: true,
    colour: '#3d4451',
    coverUrl: null,
    prices: {
      front: { amount: 10000, currency: 'EGP' },
      middle: { amount: 10000, currency: 'EGP' },
      back: { amount: 10000, currency: 'EGP' },
    },
    halls: ['Hall 1', 'Hall 2', 'Hall 3', 'Hall 4'],
  },
  {
    name: 'VOX Mall of Egypt',
    address:
      'Al-Wahat Road - 6th of October, Giza - in front of the Media Production City - the 2nd floor.',
    district: '6th of October',
    city: 'Giza',
    // Postal code: no Egypt Post office could be matched to this address with confidence.
    postalCode: null,
    // WhatsApp: the cinema publishes none of its own.
    whatsapp: null,
    latitude: 29.970543,
    longitude: 31.018697,
    transitInfo: null,
    parkingInfo: null,
    email: null,
    showContactsPublic: true,
    phones: [],
    // Prayer room: "Male and female prayer rooms are located at the G1 and C1 entrances",
    // mallofegypt.com/en/facilities-and-services.
    facilities: ['food_court', 'cafe_bar', 'free_parking', 'wheelchair_access', 'prayer_room'],
    hours: [
      { weekday: 1, closed: false, opens: '10:30', closes: '03:00' },
      { weekday: 2, closed: false, opens: '10:30', closes: '03:00' },
      { weekday: 3, closed: false, opens: '10:30', closes: '03:00' },
      { weekday: 4, closed: false, opens: '10:30', closes: '03:00' },
      { weekday: 5, closed: false, opens: '10:30', closes: '03:00' },
      { weekday: 6, closed: false, opens: '10:30', closes: '03:00' },
      { weekday: 7, closed: false, opens: '10:30', closes: '03:00' },
    ],
    specialDate: null,
    gallery: [],
    publish: true,
    colour: '#3d4451',
    coverUrl:
      'https://media0106.elcinema.com/uploads/9ad5cdee298cc9765c7d87bfa86556533633d9b3fe8f61b1cb43a3f1129ce0dd.jpg',
    prices: {
      front: { amount: 19000, currency: 'EGP' },
      middle: { amount: 19000, currency: 'EGP' },
      back: { amount: 19000, currency: 'EGP' },
    },
    // Halls by experience: elCinema's schedule gives each showtime's experience (Gold, VIP,
    // Standard): Gold and VIP are `vip`. No public source gives a screen size.
    halls: [
      { name: 'Hall 1', format: 'vip' },
      { name: 'Hall 2', format: 'vip' },
      { name: 'Hall 3', format: 'vip' },
      { name: 'Hall 4', format: 'vip' },
    ],
  },
];

export const EGYPT_2026_PEOPLE: readonly SeedPerson[] = [
  {
    fullName: 'Ahmad Bahr (Kozbara)',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'Egyptian shaabi singer and actor who has appeared in several artistic works, including the TV series Cobra (2024) and the film The Footballers (2024).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/7ccb94e3d2b98716722f25c2f6db800311981087c1a86de9f67c0d80423ec5e9.jpg',
  },
  {
    fullName: 'Ahmed Ghozzi',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: 'Egyptian actor, born in 1998. After moving to the United Kingdom, he graduated from the University of Leeds with a degree in Business Administration and studied acting in 2016. He made his acting debut in the short film Walkout 1 (2020). He returned to Egypt in September 2020 and appeared in the series Between Heaven and Earth (2021).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/7ff925571ad58a5632a751b2f45f6865f57addb520b1b3a4d9f54763702c7b60.jpg',
  },
  {
    fullName: 'Caroline Azmy',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: 'She is an Egyptian actress who studied at the Acting and Directing Department at the Higher Institute of Dramatic Arts. She appeared in a number of plays such as "Boogie and Dammam". She\'s known for the series The Godfather (2017- 2018), and Ramadan Kareem (2017).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/9e9b75977212d62fc5f09587754485e4181c31aeb3bd628655db98f2cfd8115c.jpg',
  },
  {
    fullName: 'Jana Al Ashkar',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'An Egyptian actress, who appeared in a number of works, including Full House +1, Sensitive Chord, and El Sett.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/23e601c70c4d88861baae1f95ea7a11003a6d1e58eab9c6c1a0e9dcf3232af86.jpg',
  },
  {
    fullName: 'Nour El Nabawy',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'An Egyptian actor, who is the son of actor Khaled Al Nabawy. He studied acting and theater at Santa Monica College and also studied at California State University, Northridge, USA. Nour started acting in a number of plays at the university, after which he made his onscreen debut in the series The Choice 2: Men of Shadow (2021).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/159ace482e7c9ea427b1be09e7b67311ec4efef91dc9a2a3b6269f267ffe0411.jpg',
  },
  {
    fullName: 'Abdelaziz El Naggar',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'An Egyptian director and screenwriter, who started his career by directing commercials for many companies, then went on to write series, as he participated in writing the second season of the series The Thief, and also the series Bimbo. He directed the sketches of the program Amin & Co. in its last season.',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/aa67cec717b609f7bd3e081bd46b36cc0254302acf3e818d592f08963208b62c.jpg',
  },
  {
    fullName: 'Ayman Sakr',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: 'Egyptian director, who worked as an assistant director in a number of works, including Free Fall (2016) and The Chameleon (2017).',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/7b96458bfbd41be852e21f045cf1393f480153381a6a11068ab06e5cb5c863d6.jpg',
  },
  {
    fullName: 'Karim Abdel Aziz',
    birthDate: null,
    birthPlace: 'Giza, Egypt',
    nationality: 'Egyptian',
    bio: "An Egyptian actor, born in Agouza, Giza. His father is veteran director Mohamed Abdelaziz. Karim graduated from the directing department at the High Cinema Institute in 1997, after which he worked as an assistant director for a while. He's known for his roles in Laugh, The Photo May Look Nicer, Abu Ali, The Blue Elephant and The Choice 2: Men of Shadow.",
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/d40dc2f30654100e8491d77ad64db513237c6a07b21d3ce6e4996e8b44c396ea.jpg',
  },
  {
    fullName: 'Yasmine Sabri',
    birthDate: null,
    birthPlace: 'Alexandria, Egypt',
    nationality: 'Egyptian',
    bio: 'Yasmine Sabry is an Egyptian actress who began her acting career in 2013 when she appeared in the religious program The Devil’s Steps with the preacher, Moez Masoud. Afterwards, she joined the cast of the TV series, El Helal Mountain with actor Mahmoud Abdelaziz in 2014. She starred in the series My Story, and Second Chance. She got married in 2020 to businessman Ahmed Abou Hashima.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/98cbe1e0f5d0b5379fd51f1b80189b31dd394e17beee37cb794ec9abfc110819.jpg',
  },
  {
    fullName: 'Mostafa Khater',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: 'Egyptian actor who graduated from the Faculty of Arts, Ain Shams University. He began his career in theater while at college then joined "Rumouz", a theater troupe with which he performed several plays. His breakthrough was joining the theater companies Teatro Masr and Theater of Egypt.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/0fc29eea2324a2da72e4452996c645acaa635627659310ff5ccd95e6ddaab957.jpg',
  },
  {
    fullName: 'Sara Barakah',
    birthDate: null,
    birthPlace: null,
    nationality: 'Syrian',
    bio: 'A Syrian actress, born in Damascus, Syria, where she studied theater arts. She is known for the series Suspended (2022) and for the play Bahlol and King Lear.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/820a21cf1d37f79bee96c9799064d174c910a44705f402100eef0135225526b0.jpg',
  },
  {
    fullName: 'Moataz El Tony',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: "Moataz El Tony is an Egyptian actor and director. He was born in Cairo, and graduated from the Higher Cinema Institute, directing department in 2000. After graduation, he worked as an assistant director in several films, including Africano, and Italia's War. He took advantage of his wit and presented several light comedy roles as an actor, including Love Game, and Dearest Friends.",
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/0c8a1ed0cdbf41b1dc368cc8ffd1b5e1b9b6429573d4c572aaf8675719de3f42.jpg',
  },
  {
    fullName: 'Amir Elwy',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'An Egyptian director, born on 24 July, 1985. He worked as an assistant director in Al-Helmiya Nights S6 (2016), and The Washing Machine (2020).',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl: null,
  },
  {
    fullName: 'Ahmed Hatem',
    birthDate: null,
    birthPlace: 'Giza, Egypt',
    nationality: 'Egyptian',
    bio: 'Ahmed Hatem is an Egyptian actor who was born in Dokki, Egypt. He studied Media and Sciences before joining the acting workshop of Mohamed Abdel Hadi, who recommended him for his debut role in Awqat Faragh that won wide audience and critical acclaim.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/d38fab409afd410baa7723d4f8ea69de1c031152bce3690097eb24e453414c60.jpg',
  },
  {
    fullName: 'Jamila Awad',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'Jamila Awad is an Egyptian actress who was born and raised in an artistic home; as her father is film director Adel Awad, her mother is actress Randa and her grandfather is comedian Mohamed Awad. She attended Faculty of Mass Communication at the MSA university. Her breakthrough came in 2015 with her role as Hania, a young drug addict, in the TV series, Under Control.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/0b52f40495b31581a2eea65c68f01af11855ef7b1e51a8b176323f2227276ee0.jpg',
  },
  {
    fullName: 'Sherif Mounir',
    birthDate: null,
    birthPlace: 'Ad Daqahliyah, Egypt',
    nationality: 'Egyptian',
    bio: 'Sherif Mounir is an Egyptian actor who was born in Mansoura, Dakahlia governorate in 1959. Following the advice of poet Salah Jahin, Mounir enrolled in the acting department of the Higher Institute of Theatrical Arts.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/5d8fa696fd57c4a7ec8e3d4612390ef5918f29645dc1833930b59d3ca6a7a953.jpg',
  },
  {
    fullName: 'Nesreen Amin',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'An Egyptian actress who was born in Cairo in 1984. She graduated from the Advertising Department, Faculty of Applied Arts, Helwan University, then joined the Actors’ Studio in order to study acting. After she appeared in a number of smaller roles, director Yousry Nasrallah cast her in the film Tell Us, Scheherazade.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/ae864259b12a21d50253c680a22e7185abc22b6739435ada3d6da58f812cadf9.jpg',
  },
  {
    fullName: 'Mahmoud Karim',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: 'Egyptian director born on 24 October 1984. His works include Al-Daly S1 (2007) and Abdul Kader the Foreigner (2012).',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/b9b72beb3f55482837fef613e10dcf0d3e710bba5848cf49d5549cedd637852c.jpg',
  },
  {
    fullName: 'Sara Karim',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: 'Egyptian director, born on July 11, 1983. She graduated from the Higher Institute of Cinema, Department of Directing, Class of 2006. She is known for A Wannabe Courageous (2019), Mom Is Pregnant (2021), and Ahmed Notre Dame (2021).',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/e1bd4ba81bf6a56c0d1ef0bd768a88b38c630a3c49440cbbf3a013fd4701f715.jpg',
  },
  {
    fullName: 'Bayoumi Fouad',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'Egyptian actor, Bayoumi Fouad was born in Cairo on June 16, 1965. He was part of the first class at the Center for Creative Arts and graduated from the Directing Department. Fouad got his start playing supporting roles in films including: “Ihki ya Scheherazade” (Sherazade, Tell Me a Story; 2009), “678” (2010) and “Asmaa” (2011).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/528b954284447b6644139b63c4872fd746ad2544fbceb5959c7c148f7d4904fa.jpg',
  },
  {
    fullName: 'Bassem Samra',
    birthDate: null,
    birthPlace: 'Giza, Egypt',
    nationality: 'Egyptian',
    bio: 'Bassem Samra was born and raised in one of the villages in Giza, Egypt. He began his artistic career by starring in the short film Cairo Enlightening its People, by Youssef Chahine. After that, Director Yousry Nasrallah chose him to participate in the movie Mercedes with Yusra and Zaki Fateen Abdel Wahab. The cooperation continued with Nasrallah in the movie The City.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/1f664484a80fa01707d03f2468c2fe425d6870d1c5ce6d1ec1087fdeea2672ee.jpg',
  },
  {
    fullName: 'Michel Milad Beshay',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: 'Egyptian actor who has appeared on many plays and short films. He has won several awards for his acting, most importantly Best Actor in Ebdaa competition\'s 6th Edition in 2018 for the play "The Visit". He appeared on the TV series I Am Chery.com (2019).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/e9213fc9ced480572af693522cc5b7feec63741e1f1212bc2817c6320aa7d3d1.jpg',
  },
  {
    fullName: 'Malek Emad',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'An Egyptian child actor, who appeared in a number of works, including Wrestling Pinfall (2019) and 6 Days (2025).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/608034aa051f135bed62286630a4098882bc6fcffd3bf57a244851370373e3c8.jpg',
  },
  {
    fullName: 'Akmal Shaheer',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'An Egyptian writer, director, and actor who has appeared in several drama productions, including The Choice 3: The Decision, Rose & Layla (2024), and has also written and directed the film Shish Doo (2026).',
    roles: ['director', 'writer'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/6cff608a5473bc4b676e044e4dc714d2674734cb582e5d0aec612571fdbbc8e2.jpg',
  },
  {
    fullName: 'Lamia Adel',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: 'Egyptian director who worked as an AD in many films and TV series including Bright Black (2020) and The Court (2021).',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/429d11cbbce6bbe2a88237cdefc3d4c1a901695091b7518d1c60ddd249f7f2b1.jpg',
  },
  {
    fullName: 'Yasmina El Abd',
    birthDate: null,
    birthPlace: 'Genève (fr), Switzerland',
    nationality: 'Egyptian',
    bio: 'An Egyptian actress, she is known for her participation in Looking for Ola (2022), and Daughters of Abdulrahman (2021).',
    roles: ['actor', 'composer'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/b1b923457e06c7894524caf5c5118b07d0f5499f4e89127e8c34da59ea5053af.jpg',
  },
  {
    fullName: 'Ashraf Abdel Baky',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'Egyptian actor born in Shubra. He graduated from the faculty of Commerce, Ain Shams University, then the High Institute of Performing Arts. He started acting since childhood and acted in a lot of plays with the Faculty of Commerce theater troupe and with many other amateur companies. He appeared in around 80 plays between 1979 and 1984.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/b1de234afb19a1b9089ceafe4bdb23869da38e58d7706c8ee5f0c7d3de6b829c.jpg',
  },
  {
    fullName: 'Marwan El Moslemany',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: null,
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/d8027e985dba2111cfc10bb746efb1d5d2fbf82e8b19eecbef1379a3c934485d.jpg',
  },
  {
    fullName: 'Ahmed Emad',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: null,
    roles: ['director'],
    colour: '#3d4451',
    photoUrl: null,
  },
  {
    fullName: 'Mohamed Henedy',
    birthDate: null,
    birthPlace: 'Giza, Egypt',
    nationality: 'Egyptian',
    bio: 'An Egyptian actor and comedian, born in Giza. He earned his BA from the High Cinema Institute in 1991. He began his acting career in the play Doctor Zaatar and in the TV series Look for the Origin, and The Miser and I. He also performed in plays such as The Earthly Farce.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/8fd3a58d58717ca408a28500d444af59f49779bb7a2046bebb369859051c73e2.jpg',
  },
  {
    fullName: 'Mona Zaki',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'Mona began her career acting career in the play In Formal Arabic. She studied in England while young and travelled to Kuwait and the United States with her family before enrolling in the Faculty of Mass Communication. Mona has appeared in a number of TV series, including The Family, Our People, Zezina and Gohha the Egyptian.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/b07b75a0564c2086892a8c79ad9865e4a9267a9471ebcb96d9bde3544f91ecef.jpg',
  },
  {
    fullName: 'Ahmed El Saadany',
    birthDate: null,
    birthPlace: 'Giza, Egypt',
    nationality: 'Egyptian',
    bio: 'Ahmed is a young Egyptian actor. His father, Salah Elsaadany, provided him with his first opportunity to act alongside him in a television series entitled "A Man from the Globalization Era.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/1d71bd3cd001d70e528c85afa41e8da1d1e6e90e95dc53c571c7bb4b49771bc5.jpg',
  },
  {
    fullName: 'Lebleba',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'Ninochka Manoug Kupelian better known by her stage name Lebleba is an Egyptian film actor and entertainer of Armenian origins. Started her life mocking actors and the entrepreneur “Ma’allem Seddeek” discovered her and presented her to “Al-masrah al-kawmy i.e. The National Theater” where she became famous for stand-up comedies. Anwar Wagdy and Hassan al-Seify gave her some small roles in cinema.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/478c09e51530ddb3b1c84bb2f3ee3180006dab4e48591707ef87f75274e5fba1.jpg',
  },
  {
    fullName: 'Tara Emad',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: 'Tara Emad is an Egyptian actress and model who was born in Cairo in 1993 to an Egyptian father and Yugoslavian mother. She started her career when she was 4-years-old when she appeared in a number of commercials. She started working as a clothing model at the age of 14. In 2010 when she was 17, she participated in the Miss World beauty pageant for teenagers that was held that year in Brazil.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/42358eee29eccff3d1513699159ffb9fa6536ede99528a6086ec811c4772dd3e.jpg',
  },
  {
    fullName: 'Islam Khairy',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'Islam Khairy is an Egyptian director. He started his career as an assistant director in the film "Ahlam Omrena" (The Dreams of Our Lives) in 2005. He also worked in the films "Keda Reda" and "Khareg Ala Elqanun" (The Outlaw). He debuted as a director in 2010 by becoming one of the directors of the first season of the television series "El Kebir".',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/8c896dda26981a9d0a0c80e13a64b40a44743b91542265c7f19d4b46a82c299f.jpg',
  },
  {
    fullName: 'Emad El Gazwy',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'An Egyptian director, born on November 4, 1985. He worked as an assistant director in the television series, which are: (Sekkat Al-Hilali, Tarabi in Ezzo, Safiya Hospital, Ibn Halal, and Go and Return).',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/996b2cfddabe5ff2a57dee44875688bdcd901921469a766bec81f093b7595eff.jpg',
  },
  {
    fullName: 'Ahmed El Sakka',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'Ahmed Mohamed Salah El Din El Sekka graduated from the Institute of Theatrical Arts in the year 1993. He is the son of the director Salah El Sakka. Ahmed started his acting career in television where he took part in the series: (Al Nawa), (Ali Baba wa Al Arbain Harami), (Nisf Rabie Al Akhir), (Min Al Lazi La Yohib Fatma), (Hilm Al Janoob) and (Al Zawag Ala Waraq Solifan).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/2268328b39ea214e6ed4d52eb7e1ef3a4d600c27dc40aecc08d937effc307389.jpg',
  },
  {
    fullName: 'Yasmin Abdulaziz',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'Yasmin Mohamed Abd Al Aziz was born in Cairo (where her father worked as a hotelier). She enrolled in (the Modern Academy) in Maadi and began her television career at the age of five with appearances in commercials. Yasmin was (recruited into the industry through a friend of her mother’s who managed an advertising production firm).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/6885d329fe17e549b344c58fe0482b3869103c09d0cdc6f56f1ac88c822abc3f.jpg',
  },
  {
    fullName: 'Mohamed Radwan',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: "An Egyptian actor, who began his career in the late eighties. He joined actor Mohamed Sobhy's troupe, with whom he worked in theater and television. Among the plays in which he participated are The Auction (1989), and Carmen (2000), and his series include: Wanis's Dialy Life (1997) and Anonymously (2013). Among his films are Coming So Fast (2005), and 678 (2010).",
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/36f193141744460739d1e45bbbbdc630aa804808dfd7cf93210a38c801db79b0.jpg',
  },
  {
    fullName: 'Moatasem Al Nahar',
    birthDate: null,
    birthPlace: 'Saudi Arabia',
    nationality: 'Syrian',
    bio: 'A Syrian actor who graduated from the Faculty of Law, then studied at the Higher Institute of Dramatic Arts in Damascus. He made his acting debut in 2007 in the series The Time of Fear, as well as Khalid Ibn Al-Walid S2. Some of his other credits are School Days S1 (2011), Red Lipstick (2014) and Orchidia (2017).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/aef642456ca57388e77699316da672e1701102abd772e3be32dc66de5fabdc34.jpg',
  },
  {
    fullName: 'Donia Maher',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'Donia Maher is an Egyptian actress. She was born in Cairo in 1979, and studied acting at the High Institute of Theatrical Arts. After her graduation, she acted on stage in several plays, until her breakthrough came with her role in the independent film “Al Khorug lel Nahar” (Coming Forth by Day), which was highly regarded in Egypt and many international film festivals.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/bec037583085144dae0cae7f8716ccec2336a0768384fd7dff86dd0407015655.jpg',
  },
  {
    fullName: 'Mostafa Abu Seriea',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: 'An Egyptian actor, born in Alexandria. He graduated from the Faculty of Arts, Alexandria University, Department of Theater. Participated in some commercials and then turned to acting. Among his most prominent works include The Other Half, Hold Your Position, Neon Lamp, and Grandpa Nahnouh.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/016dc4e461ca8542576db731cfe7502f300027c16bf0a64c92650efe540231c3.jpg',
  },
  {
    fullName: 'Ahmed Khaled Amin',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: 'An Egyptian actor and director, he co-starred in the movie Two Girls from Egypt in 2010 by director and scriptwriter Mohamed Amin. He also worked as an assistant director in some films such as Nanny Doody (2008), The Three Are Working Her (2010) and the series The Alleys of Bucharest (2015).',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/c8fd51b132849c65db6fe23d40a480c86d88f047a2031e2e5c6a28c404d025b9.jpg',
  },
  {
    fullName: 'Mohamed Emam',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'Egyptian actor Mohamed Emam was born on December 16, 1984 and graduated from the American University in Cairo. He first began his career in the arts as a child when he starred alongside his father Adel Emam in the film “Hanafi El Abha” (The Magnificent Hanafi) in 1990.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/3b33697095d1b7378d7bdfbdb19938c8b6282a798dccdd250c8c8ab5c504ddbb.jpg',
  },
  {
    fullName: 'Chico',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: "During university, Chico created a production company with his friends called Tamr Hindi that produced parodies of famous Egyptian movies, the most famous of theses parodies was Men for Whom Nothing's Impossible, which attracted the attention of producer Mohamed Hefzy, who at produced their first series Poster and Parody, which parodied an Egyptian classic film in each episode.",
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/cbad85691abd5ff19f6f44f3077ab39d3835967a5b290e3b4faf9444a1921484.jpg',
  },
  {
    fullName: 'Khaled El Sawy',
    birthDate: null,
    birthPlace: 'Alexandria, Egypt',
    nationality: 'Egyptian',
    bio: "Egyptian actor, born in Alexandria in 1963. He studied law at Cairo University, where he started acting on the university's theater, and after graduating in 1985, he studied directing at the Academy of Arts till 1993. He then started working as an assistant director on the film A Fish and 4 Sharks, then as a director for several of the Nile International network's satellite channels.",
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/8d24d26729bd099cee329838d3857cbcf1aa1a189056be16022687a3d5c26333.jpg',
  },
  {
    fullName: 'Yara Elsokkary',
    birthDate: null,
    birthPlace: 'Saudi Arabia',
    nationality: 'Egyptian',
    bio: 'Egyptian actress and model. She began her career as a fashion model and was crowned Miss Egypt for Environment and Tourism in 2023. She has appeared in films such as The Money (2019) and The Knight.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/42bfea7d38281d9de56fd708e813148172f9b9ab1a59c61d9deae20850ca730c.jpg',
  },
  {
    fullName: 'Hussein El Minabbawi',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'Huseein El Menebbawy is an Egyptian director. He worked as an assistant director in numerous films, including the 2008 "Leilet El Baby Doll" (The Baby Doll Night). He debuted as a director in the television series "Add Tanazoly". He also directed the 2015 action/crime film "Shadd Agzaa" (Gun Racking).',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/904f0d83de785970e9f90bd67e661e2839651aa0565c5d6bdc135085eebc19e9.jpg',
  },
  {
    fullName: 'Ahmed Yehia',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: 'An Egyptian director who served as an assistant director on a number of works, including the series Al Maddah S2: The Legend of the Valley (2022).',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/9457e191dfe46eaf16b1a91f94edf2e08b449e344c08120a2e2a257bc3e642b4.jpg',
  },
  {
    fullName: 'Ahmed Helmy',
    birthDate: null,
    birthPlace: 'Al Qalyubiyah, Egypt',
    nationality: 'Egyptian',
    bio: 'Ahmed Helmy is an Egyptian actor who was born in Benha and moved to KSA at the age of eight. He graduated from the Higher Institute of Theatrical Arts and pursued a diverse career including interior design and media production.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/43cb844989e586ed3874b1ebe5e0a17414abe221b30e2d64e4411f2b133a2421.jpg',
  },
  {
    fullName: 'Amina Khalil',
    birthDate: null,
    birthPlace: 'US',
    nationality: 'Egyptian',
    bio: 'Amina Khalil was born in USA on the 26th of October 1988. Her uncle is the famous Jazz musician Yehia Khalil. She studied acting at the American University in Cairo. She graduated in 2009 and travelled to the United States where she studied at the Lee Strasberg Theatre and Film Institute.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/4c88ff61b2e7811c462fefa529ac878bab29c0c878b44fa2a1ebd9a79f477efe.jpg',
  },
  {
    fullName: 'Majed El Masry',
    birthDate: null,
    birthPlace: 'Al Gharbiyah, Egypt',
    nationality: 'Egyptian',
    bio: 'A singer and actor who was born in Tanta. He graduated from Al Azhar University and his talent was discovered in school where he studied the art of popular and classical dance and ballet. He started by singing in night clubs with his wife at the time singer “Mona Ish Ish” where they made their own duet called Maged and Mona.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/0c10062969aa3160b02fe93123c83c8ddb61938c42ef940efc0a8bd6b8bb6cec.jpg',
  },
  {
    fullName: 'Mazen Ashraf',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'An Egyptian writer and director, who directed and co-wrote the movie Five Rounds (2023), starring Adam El Sharkawy, Majed El Masry, and Aida El Ayoubi.',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/c897177cbb21c0552c10ee341de7b2d870397b09a005e3f2fe9610249132ea05.jpg',
  },
  {
    fullName: 'Hamdy Al Merghany',
    birthDate: null,
    birthPlace: 'Suez, Egypt',
    nationality: 'Egyptian',
    bio: "He is an Egyptian actor who graduated from the Faculty of Law, Ain Shams University and obtained a master's degree in law. He started acting on Teatro Egypt's stage in 2013. In 2014, he took part in the sitcom, My Dad, Mom and Me.",
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/dff9c8b3832ba0c1d7c831b725c4d7e359c0cad3f25b3f5179f4cb80ac162e64.jpg',
  },
  {
    fullName: 'Mohamed Osama',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: "He is an Egyptian actor who graduated from the Faculty of Commerce in Cairo University, after which he joined Khaled Galal's acting school in the Opera House's Creativity Center. He debuted his career through the sitcom, Khames & Goma'aa (2010). He is known for Hibiscus-Man (2013), Female Cousins (2012), and Teatro Masr (2013- 2018).",
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/0efcc1347c946f959984033699b575c5d0ee6a52ea55d1059853823d604e9770.jpg',
  },
  {
    fullName: 'Mohamed Mahmoud',
    birthDate: null,
    birthPlace: 'Cairo, Egypt',
    nationality: 'Egyptian',
    bio: '“Mohammed Mahmoud” is a theatre actor and producer. Born in Cairo on September 21, 1951, he received a degree in Social Work in 1973 and a degree from the High Institute for Theatrical Arts in 1981. He went onto to get an advanced degree in production in 1985.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/51f5437d63f2b0122bdcea907e258d3a9f17f6a010aae629ca73d2c851f88fe8.jpg',
  },
  {
    fullName: 'Omar Rozik',
    birthDate: null,
    birthPlace: 'Giza, Egypt',
    nationality: 'Egyptian',
    bio: 'Egyptian actor, born in Giza Governorate. He studied at the Academy of Arts at the Higher Institute of Dramatic Arts, Department of Acting and Directing. He is the son of director and actor, Rozik El Bahnasawy. His works, include: Kings of Virility (2021), and Cairo: Kabul (2021).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/157f57bf2882b1447eb187dbaa526d4f99bdbd332c9135c711f124cecb522bae.jpg',
  },
  {
    fullName: 'Youssef Raafat',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'An Egyptian actor who appeared in a number of works, including the series You Let Go First (2023) and Sodfa (2024).',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/e701a1f0b97eddbd3f1e3c3cd44271db488d7493b2db1080325198230a985439.jpg',
  },
  {
    fullName: 'Tara Abboud',
    birthDate: null,
    birthPlace: null,
    nationality: 'Jordanian',
    bio: 'A Palestinian-Jordanian actress, chosen by Screen International magazine as one of the Arab Stars of Tomorrow at the 42nd session of the Cairo International Film Festival 2020.',
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/58e7281b336b8285a171de57a2d8dd51d2c7bcfd5e10abccad2af9afb4b544ec.jpg',
  },
  {
    fullName: 'Yasser Al Yasseri',
    birthDate: null,
    birthPlace: null,
    nationality: 'Iraqi',
    bio: 'An Iraqi director who started his career early, as he began directing music videos and had a positive impact in bringing about a qualitative shift in Gulf music videos, which earned him the title of Best Arab Director three times. He then moved on to directing and producing television series, documentaries, and feature films.',
    roles: ['director'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/2c6daf12b5eb90e9a48e15320ecfeaf049e38ec051973efcddb736a09150dee4.jpg',
  },
  {
    fullName: 'Ahmed Malek',
    birthDate: null,
    birthPlace: 'Egypt',
    nationality: 'Egyptian',
    bio: "Ahmed Malek Mostafa is an Egyptian young actor who started his career with small roles in films like “Mafesh Faida” (There's no Hope) and the TV series “Ahlamna Elhelwa” (Our Sweet Dreams), but his big break came with his role in the hit series “Al Gama'a” (The Brotherhood) were he played the role of young Hassan El Banna, leader of the Muslim Brotherhood, a performance that was praised by…",
    roles: ['actor'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/d430ebdc480c6ff4c61ca3c201e0c8f713a82dc218b8f8aaa5306e66e05ee40e.jpg',
  },
  {
    fullName: 'Khaled Mansour',
    birthDate: null,
    birthPlace: null,
    nationality: 'Egyptian',
    bio: 'An Egyptian director and writer. He studied film directing and screenwriting in several film workshops in Egypt and graduated from the Faculty of Arts, Cairo University. He directed three short films: Mulberry Island, The Dervish, and Two Winter Nights, which were screened in numerous local and international film festivals and won several awards.',
    roles: ['director', 'writer'],
    colour: '#3d4451',
    photoUrl:
      'https://media0106.elcinema.com/uploads/4ac420fe4dc32190a4073f5d079cf89a2253d6977fff4bfb6e89e27f802b9a61.jpg',
  },
];

export const EGYPT_2026_MOVIES: readonly SeedMovie[] = [
  // elCinema 2098547; runtime: ESTIMATED from real cinema schedules (typical repeat every 180 min); release: elCinema; rating: elCinema users, 2026-10-29
  {
    title: 'Mahmoud El Tany',
    status: 'now_showing',
    synopsis:
      'It follows two contradictory young men with the same name, which puts them in unexpected, strange and funny situations at the same time.',
    runtimeMinutes: 150,
    releaseInDays: 0,
    releaseDate: '2026-08-12',
    ageRating: '12+',
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: null,
    budgetLabel: null,
    filmingLocations: null,
    rating: 6.9,
    ratingSource: 'elCinema users',
    genres: ['comedy'],
    videos: [
      {
        youtubeId: 'ejkjmpG__8g',
        title: 'Official trailer: Mahmoud El Tany',
        kind: 'trailer',
        durationSeconds: 123,
      },
      {
        youtubeId: 'mqluh0EmUP8',
        title: 'First teaser: Mahmoud El Tany',
        kind: 'teaser',
        durationSeconds: 49,
      },
    ],
    photos: [
      {
        kind: 'still',
        caption: 'Still from Mahmoud El Tany',
        url: 'https://media0106.elcinema.com/uploads/c3e9d50e1d8f1c4db33cec7b31e4138b8a17ec3866dbbd4f955600bb65732908.jpg',
      },
      {
        kind: 'still',
        caption: 'Still from Mahmoud El Tany',
        url: 'https://media0106.elcinema.com/uploads/d5c123517bf718e8a84d2211eb4bc48a90915b8774af1f070a9533a21ded1548.jpg',
      },
      {
        kind: 'still',
        caption: 'Still from Mahmoud El Tany',
        url: 'https://media0106.elcinema.com/uploads/6154a689dc66f40a13a2281ac7bf820a6d9ac9663d800ee9646183b93955ad13.jpg',
      },
    ],
    credits: [
      { person: 'Ahmad Bahr (Kozbara)', role: 'actor' },
      { person: 'Ahmed Ghozzi', role: 'actor' },
      { person: 'Caroline Azmy', role: 'actor' },
      { person: 'Jana Al Ashkar', role: 'actor' },
      { person: 'Abdelaziz El Naggar', role: 'director' },
      { person: 'Ayman Sakr', role: 'director' },
    ],
    featuredPosition: null,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/90484485b73db201e63b126aa642c23f530d7c19d19c09f16167976e1167ca21.jpg',
  },
  // elCinema 2099520; runtime: ESTIMATED from real cinema schedules (typical repeat every 150 min); release: elCinema; rating: elCinema users, 2026-10-29
  {
    title: 'Matloub Aaeleyan',
    status: 'now_showing',
    synopsis:
      'The film follows an Interpol agent who takes on a complex joint mission with one of his female colleagues. During the mission, he is forced to encounter unexpected characters, setting off a series of situations, crises, and unforeseen twists.',
    runtimeMinutes: 135,
    releaseInDays: 0,
    releaseDate: '2026-10-07',
    ageRating: '12+',
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: 'Synergy Plus',
    budgetLabel: null,
    filmingLocations: null,
    rating: 4.5,
    ratingSource: 'elCinema users',
    genres: ['comedy'],
    videos: [
      {
        youtubeId: '0rl9TfR8kN0',
        title: 'Official trailer: Matloub Aaeleyan',
        kind: 'trailer',
        durationSeconds: 153,
      },
    ],
    photos: [
      {
        kind: 'still',
        caption: 'From the official trailer',
        url: 'https://i.ytimg.com/vi/0rl9TfR8kN0/maxresdefault.jpg',
      },
    ],
    credits: [
      { person: 'Karim Abdel Aziz', role: 'actor' },
      { person: 'Yasmine Sabri', role: 'actor' },
      { person: 'Mostafa Khater', role: 'actor' },
      { person: 'Sara Barakah', role: 'actor' },
      { person: 'Moataz El Tony', role: 'director' },
      { person: 'Amir Elwy', role: 'director' },
    ],
    featuredPosition: 2,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/ee4bc4c0eb9fadf422be6a8aeb9f85808bac76797d1aba6b86eed76af4ae848f.jpg',
  },
  // elCinema 2095662; runtime: The Numbers; release: elCinema; rating: elCinema users, 2026-10-29
  {
    title: 'Red Flag',
    status: 'now_showing',
    synopsis:
      'The story follows the pilot Ahmed and his wife, an advertising company manager, highlighting the challenges of love, hesitation, trust, and infidelity in young couples’ relationships.',
    runtimeMinutes: 100,
    releaseInDays: 0,
    releaseDate: '2026-09-09',
    ageRating: '16+',
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: 'Rasheedy Films',
    budgetLabel: null,
    filmingLocations: null,
    rating: 4.8,
    ratingSource: 'elCinema users',
    genres: ['comedy'],
    videos: [
      {
        youtubeId: 'Z9xAzR5Owdw',
        title: 'Final trailer: Red Flag',
        kind: 'trailer',
        durationSeconds: 110,
      },
      { youtubeId: 'CErdVCPxfPE', title: 'Teaser: Red Flag', kind: 'teaser', durationSeconds: 23 },
    ],
    photos: [
      {
        kind: 'still',
        caption: 'Still from Red Flag',
        url: 'https://media0106.elcinema.com/uploads/3d70d6f626b991b7c21001854ea3bb7a082ab52bf160cd879f37290cefc27f94.jpg',
      },
    ],
    credits: [
      { person: 'Ahmed Hatem', role: 'actor' },
      { person: 'Jamila Awad', role: 'actor' },
      { person: 'Sherif Mounir', role: 'actor' },
      { person: 'Nesreen Amin', role: 'actor' },
      { person: 'Mahmoud Karim', role: 'director' },
      { person: 'Sara Karim', role: 'director' },
    ],
    featuredPosition: null,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/f9a1b99df382ff9e8a7f9382bf60aa96dda55eb98680fd60c85bfe5f22b91642.jpg',
  },
  // elCinema 2099939; runtime: PLACEHOLDER: not announced yet; release: elCinema; rating: elCinema users, 2026-10-29
  {
    title: 'Shish Doo',
    status: 'now_showing',
    synopsis:
      'Over the course of one night, two friends, Adel and Nabil, find an unconscious wealthy young man and decide to kidnap him for ransom to escape poverty and despair. As events escalate, the kidnappers’ interests become entangled with the young man’s family and a powerful man who exploits his disappearance, revealing class conflicts, power struggles, and moral collapse.',
    runtimeMinutes: 110,
    releaseInDays: 0,
    releaseDate: '2026-09-24',
    ageRating: '12+',
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: null,
    budgetLabel: null,
    filmingLocations: null,
    rating: 4.2,
    ratingSource: 'elCinema users',
    genres: ['comedy'],
    videos: [
      {
        youtubeId: 'K69cgezvS5s',
        title: 'Official trailer: Shish Doo',
        kind: 'trailer',
        durationSeconds: 119,
      },
    ],
    photos: [
      {
        kind: 'still',
        caption: 'Still from Shish Doo',
        url: 'https://media0106.elcinema.com/uploads/a948405366001e78adce0c8a6693c2a5e5de92706b31293d3d32606a31ccf8ad.jpg',
      },
    ],
    credits: [
      { person: 'Bayoumi Fouad', role: 'actor' },
      { person: 'Bassem Samra', role: 'actor' },
      { person: 'Michel Milad Beshay', role: 'actor' },
      { person: 'Malek Emad', role: 'actor' },
      { person: 'Akmal Shaheer', role: 'director' },
      { person: 'Lamia Adel', role: 'director' },
    ],
    featuredPosition: null,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/7ee673dad6a9cc695929303bf427bb2b1fe0481082b1e95d3d98f9973957f60b.jpg',
  },
  // elCinema 2099773; runtime: ESTIMATED from real cinema schedules (typical repeat every 120 min); release: elCinema; rating: elCinema users, 2026-10-29
  {
    title: 'Wala Kan Ala El-Bal',
    status: 'now_showing',
    synopsis:
      'In the heart of Luxor, Younes embarks on a romantic and comedic adventure when he becomes in charge of a multinational tourist group. While he tries to communicate with them in four different languages, he falls in love with a girl in the middle of ancient temples, and encounters funny situations that prove that the language of the heart is the truest, no matter how different the tongues are.',
    runtimeMinutes: 105,
    releaseInDays: 0,
    releaseDate: '2026-10-21',
    ageRating: 'G',
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: 'Film Square Productions',
    budgetLabel: null,
    filmingLocations: null,
    rating: 7.0,
    ratingSource: 'elCinema users',
    genres: ['comedy', 'romance'],
    videos: [
      {
        youtubeId: 'RlC8hGVft6g',
        title: 'Official trailer: Wala Kan Ala El-Bal',
        kind: 'trailer',
        durationSeconds: 97,
      },
    ],
    photos: [
      {
        kind: 'still',
        caption: 'Still from Wala Kan Ala El-Bal',
        url: 'https://media0106.elcinema.com/uploads/a91759d84d1f59296a044aaff2d94260b637d0c5470904e24cf52203bf1b501d.jpg',
      },
    ],
    credits: [
      { person: 'Nour El Nabawy', role: 'actor' },
      { person: 'Yasmina El Abd', role: 'actor' },
      { person: 'Ashraf Abdel Baky', role: 'actor' },
      { person: 'Marwan El Moslemany', role: 'actor' },
      { person: 'Ahmed Emad', role: 'director' },
    ],
    featuredPosition: 3,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/c2259345b6e390e156fad302be44c8ed805265cd00474c3d17f0fbb603652c6c.jpg',
  },
  // elCinema 2069657; runtime: PLACEHOLDER: not announced yet; release: elCinema; rating: elCinema users, 2026-10-29
  {
    title: 'El Gawahergy',
    status: 'now_showing',
    synopsis:
      'A jeweler gets into many troubles and embarrassing situations because of his wife, resulting into many comedic situations.',
    runtimeMinutes: 110,
    releaseInDays: 0,
    releaseDate: '2026-08-06',
    ageRating: '12+',
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: null,
    budgetLabel: null,
    filmingLocations: null,
    rating: 5.9,
    ratingSource: 'elCinema users',
    genres: ['comedy'],
    videos: [
      {
        youtubeId: 'VmmN6XhsCQo',
        title: 'Official trailer: El Gawahergy',
        kind: 'trailer',
        durationSeconds: 130,
      },
      {
        youtubeId: 'hXNcgOkmKr0',
        title: 'Official teaser: El Gawahergy',
        kind: 'teaser',
        durationSeconds: 27,
      },
    ],
    photos: [
      {
        kind: 'still',
        caption: 'From the official trailer',
        url: 'https://i.ytimg.com/vi/VmmN6XhsCQo/maxresdefault.jpg',
      },
    ],
    credits: [
      { person: 'Mohamed Henedy', role: 'actor' },
      { person: 'Mona Zaki', role: 'actor' },
      { person: 'Ahmed El Saadany', role: 'actor' },
      { person: 'Lebleba', role: 'actor' },
      { person: 'Islam Khairy', role: 'director' },
      { person: 'Emad El Gazwy', role: 'director' },
    ],
    featuredPosition: 5,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/a4a1fc4dd46c127618712442698a7dadbc4ed0594dcd2d6db0c781a7e1d6edf0.jpg',
  },
  // elCinema 2098609; runtime: ESTIMATED from real cinema schedules (typical repeat every 150 min); release: elCinema; rating: elCinema users, 2026-10-29
  {
    title: 'Khally Balak Min Nafsak',
    status: 'now_showing',
    synopsis:
      'Alaa, a radio host who fears commitment, enters relationships that end for trivial reasons until he meets Farida, who seems perfect. He then discovers she is one of the largest arms dealers. When he tries to leave her, she forces him to marry her, dragging him into a series of dangerous situations.',
    runtimeMinutes: 135,
    releaseInDays: 0,
    releaseDate: '2026-07-17',
    ageRating: '12+',
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: 'Synergy Plus',
    budgetLabel: null,
    filmingLocations: null,
    rating: 7.2,
    ratingSource: 'elCinema users',
    genres: ['comedy', 'action'],
    videos: [
      {
        youtubeId: 'woyV7phcNzU',
        title: 'Official trailer: Khally Balak Min Nafsak',
        kind: 'trailer',
        durationSeconds: 123,
      },
    ],
    photos: [
      {
        kind: 'still',
        caption: 'From the official trailer',
        url: 'https://i.ytimg.com/vi/woyV7phcNzU/maxresdefault.jpg',
      },
    ],
    credits: [
      { person: 'Ahmed El Sakka', role: 'actor' },
      { person: 'Yasmin Abdulaziz', role: 'actor' },
      { person: 'Lebleba', role: 'actor' },
      { person: 'Mohamed Radwan', role: 'actor' },
      { person: 'Moataz El Tony', role: 'director' },
      { person: 'Amir Elwy', role: 'director' },
    ],
    featuredPosition: null,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/044752b9e0d459579c67545180ae42f534adea2a963af175cb3591492f125ce4.jpg',
  },
  // elCinema 2096928; runtime: ESTIMATED from real cinema schedules (typical repeat every 150 min); release: elCinema; rating: elCinema users, 2026-10-29
  {
    title: 'Naseeb',
    status: 'now_showing',
    synopsis:
      'The story takes place at a tourist resort in Hurghada, where a wealthy widow inherits the resort following the death of her billionaire husband. While managing the resort, she goes through several romantic experiences in search of a suitable life partner, until she meets a man with whom she falls in love.',
    runtimeMinutes: 135,
    releaseInDays: 0,
    releaseDate: '2026-10-28',
    ageRating: '12+',
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: 'Albatros Production',
    budgetLabel: null,
    filmingLocations: null,
    rating: 4.3,
    ratingSource: 'elCinema users',
    genres: ['romance', 'comedy'],
    videos: [
      {
        youtubeId: 'K5AJHNrkNpA',
        title: 'Official trailer: Naseeb',
        kind: 'trailer',
        durationSeconds: 123,
      },
    ],
    photos: [
      {
        kind: 'still',
        caption: 'From the official trailer',
        url: 'https://i.ytimg.com/vi/K5AJHNrkNpA/maxresdefault.jpg',
      },
    ],
    credits: [
      { person: 'Yasmine Sabri', role: 'actor' },
      { person: 'Moatasem Al Nahar', role: 'actor' },
      { person: 'Donia Maher', role: 'actor' },
      { person: 'Mostafa Abu Seriea', role: 'actor' },
      { person: 'Ahmed Khaled Amin', role: 'director' },
    ],
    featuredPosition: 1,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/15674d5ca58202e4030b0a67380bc2b450983b7643dfac0a7a4b5adf56e1bf9a.jpg',
  },
  // elCinema 2093181; runtime: Arabic Wikipedia; release: elCinema; rating: elCinema users, 2026-10-29
  {
    title: 'Saqr w Kanarya',
    status: 'now_showing',
    synopsis:
      'Saqr falls in love with fashion designer Kanarya, but their love story becomes complicated due to complex family issues involving her sister and brother-in-law.',
    runtimeMinutes: 124,
    releaseInDays: 0,
    releaseDate: '2026-06-21',
    ageRating: '16+',
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: 'Oscar for Distribution and Theaters',
    budgetLabel: null,
    filmingLocations: null,
    rating: 7.3,
    ratingSource: 'elCinema users',
    genres: ['action', 'comedy', 'romance'],
    videos: [
      {
        youtubeId: 'aBJICCgUCXg',
        title: 'Official trailer: Saqr w Kanarya',
        kind: 'trailer',
        durationSeconds: 171,
      },
    ],
    photos: [
      {
        kind: 'still',
        caption: 'Still from Saqr w Kanarya',
        url: 'https://media0106.elcinema.com/uploads/6fffef6ed0866721e80cf360b092a6efcaa2a4fc5939e280ea4b2d623f732b19.jpg',
      },
    ],
    credits: [
      { person: 'Mohamed Emam', role: 'actor' },
      { person: 'Chico', role: 'actor' },
      { person: 'Khaled El Sawy', role: 'actor' },
      { person: 'Yara Elsokkary', role: 'actor' },
      { person: 'Hussein El Minabbawi', role: 'director' },
      { person: 'Ahmed Yehia', role: 'director' },
    ],
    featuredPosition: 4,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/719ba2085a234c56a4836629b3e324814578556e4db171906781a06247494a9b.jpg',
  },
  // elCinema 2100998; runtime: PLACEHOLDER: not announced yet; release: elCinema
  {
    title: 'Hadoota',
    status: 'coming_soon',
    synopsis:
      'A man loses his parents during childhood and is raised by a foster family, but as he grows older, he encounters numerous comical and unexpected situations that change the course of his life.',
    runtimeMinutes: 110,
    releaseInDays: 0,
    releaseDate: '2026-11-11',
    ageRating: null,
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: 'Film Square Productions',
    budgetLabel: null,
    filmingLocations: null,
    genres: ['drama', 'comedy'],
    videos: [],
    photos: [],
    credits: [
      { person: 'Ahmed Helmy', role: 'actor' },
      { person: 'Amina Khalil', role: 'actor' },
      { person: 'Majed El Masry', role: 'actor' },
      { person: 'Khaled El Sawy', role: 'actor' },
      { person: 'Mazen Ashraf', role: 'director' },
    ],
    featuredPosition: null,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/c1bdd5586b5b40a06d90eadb112b9ce99020cd9452cc5ed3848ef33fd85a1df8.jpg',
  },
  // elCinema 2101989; runtime: PLACEHOLDER: not announced yet; release: Akhbar El Yom, 2026-10: in cinemas 19 November
  {
    title: 'Crypto',
    status: 'coming_soon',
    synopsis:
      'The story follows an Italian mafia organization that contacts the two sons of its deceased leader, who live in Egypt, to inform them of their inheritance rights. However, two Egyptian men impersonate them and travel to Italy, where they find themselves caught up in a series of unexpected situations and problems.',
    runtimeMinutes: 110,
    releaseInDays: 0,
    releaseDate: '2026-11-19',
    ageRating: null,
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: null,
    budgetLabel: null,
    filmingLocations: null,
    genres: ['comedy'],
    videos: [
      {
        youtubeId: 'KqPKZJ_9KFc',
        title: 'Official trailer: Crypto',
        kind: 'trailer',
        durationSeconds: 130,
      },
      {
        youtubeId: 'mWCnEu17SrA',
        title: 'Official teaser: Crypto',
        kind: 'teaser',
        durationSeconds: 35,
      },
    ],
    photos: [
      {
        kind: 'still',
        caption: 'From the official trailer',
        url: 'https://i.ytimg.com/vi/KqPKZJ_9KFc/maxresdefault.jpg',
      },
    ],
    credits: [
      { person: 'Hamdy Al Merghany', role: 'actor' },
      { person: 'Mohamed Osama', role: 'actor' },
      { person: 'Bayoumi Fouad', role: 'actor' },
      { person: 'Mohamed Mahmoud', role: 'actor' },
    ],
    featuredPosition: null,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/5bd6385d635af60e6209820de65c2fce734c547ebed363483457d718c4aa8296.jpg',
  },
  // elCinema 2100677; runtime: PLACEHOLDER: not announced yet; release: ESTIMATED: press says December 2026 (New Year season), no fixed date
  {
    title: 'Mamsos',
    status: 'coming_soon',
    synopsis:
      "A group of young people embark on an exploratory adventure to investigate Egypt's most famous locations rumored to be haunted by jinn, aiming to uncover the truth behind the legends surrounding them. As their journey unfolds, they encounter a series of mysterious incidents and inexplicable events that alter the course of their adventure, confronting them with secrets that stir up doubt and fear.",
    runtimeMinutes: 110,
    releaseInDays: 0,
    releaseDate: '2026-12-24',
    ageRating: null,
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: null,
    budgetLabel: null,
    filmingLocations: null,
    genres: ['thriller', 'mystery'],
    videos: [
      {
        youtubeId: 'gHyR9V6dvQA',
        title: 'Official teaser: Mamsos',
        kind: 'teaser',
        durationSeconds: 44,
      },
    ],
    photos: [
      {
        kind: 'still',
        caption: 'Still from Mamsos',
        url: 'https://media0106.elcinema.com/uploads/5efaa5232f4ae6c17390e63ea9b98a8d50e7eb67b1c4cbfa18ddee21f419f086.jpg',
      },
      {
        kind: 'still',
        caption: 'Still from Mamsos',
        url: 'https://media0106.elcinema.com/uploads/8c6c9bc096594963239c40ae902a8bf47efd7bff7c825c1e59a545c7eaae0568.jpg',
      },
    ],
    credits: [
      { person: 'Yasmina El Abd', role: 'actor' },
      { person: 'Omar Rozik', role: 'actor' },
      { person: 'Youssef Raafat', role: 'actor' },
      { person: 'Tara Abboud', role: 'actor' },
      { person: 'Yasser Al Yasseri', role: 'director' },
    ],
    featuredPosition: null,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/f3b3d749e6a324e57f50052a96eb1c1d7a8857de3687caedf41677d4f9b69af3.jpg',
  },
  // elCinema 2100835; runtime: PLACEHOLDER: not announced yet; release: elCinema
  {
    title: 'Leila Bazet Khales',
    status: 'coming_soon',
    synopsis:
      "A social comedy about young people's struggles and the challenges of the digital age, full of comic ironies.",
    runtimeMinutes: 110,
    releaseInDays: 0,
    releaseDate: '2026-11-18',
    ageRating: null,
    language: 'Arabic',
    country: 'Egypt',
    productionCompany: 'Rasheedy Films',
    budgetLabel: null,
    filmingLocations: null,
    genres: ['comedy'],
    videos: [],
    photos: [
      {
        kind: 'still',
        caption: 'Still from Leila Bazet Khales',
        url: 'https://media0106.elcinema.com/uploads/05bbfdbc901bc8dd3a0a684d96bf1e44a6be396035ef4b05d2b0217e4f49bde2.jpg',
      },
      {
        kind: 'still',
        caption: 'Still from Leila Bazet Khales',
        url: 'https://media0106.elcinema.com/uploads/f7b8a6056fbb9b46831427ed3d88ddc0612e4476d6d924e212f997ec05136a8d.jpg',
      },
    ],
    credits: [
      { person: 'Ahmed Malek', role: 'actor' },
      { person: 'Tara Emad', role: 'actor' },
      { person: 'Michel Milad Beshay', role: 'actor' },
      { person: 'Khaled El Sawy', role: 'actor' },
      { person: 'Khaled Mansour', role: 'director' },
    ],
    featuredPosition: null,
    colour: '#3d4451',
    posterUrl:
      'https://media0106.elcinema.com/uploads/2511f1fda7a004beff1103c6340f08bb4394b044cd2e195ae363bf40c97cf7c0.jpg',
  },
];

export const EGYPT_2026_SHOWTIMES: readonly SeedShowtimeSlot[] = [
  {
    theater: 'VOX City Centre Almaza',
    hall: 'Hall 1',
    startTime: '12:30',
    movie: 'Matloub Aaeleyan',
  },
  {
    theater: 'VOX City Centre Almaza',
    hall: 'Hall 2',
    startTime: '13:00',
    movie: 'Wala Kan Ala El-Bal',
  },
  {
    theater: 'VOX City Centre Almaza',
    hall: 'Hall 3',
    startTime: '13:30',
    movie: 'Matloub Aaeleyan',
  },
  { theater: 'VOX City Centre Almaza', hall: 'Hall 4', startTime: '14:30', movie: 'Naseeb' },
  {
    theater: 'VOX City Centre Almaza',
    hall: 'Hall 2',
    startTime: '15:30',
    movie: 'Wala Kan Ala El-Bal',
  },
  {
    theater: 'VOX City Centre Almaza',
    hall: 'Hall 1',
    startTime: '17:30',
    movie: 'Matloub Aaeleyan',
  },
  {
    theater: 'VOX City Centre Almaza',
    hall: 'Hall 2',
    startTime: '18:00',
    movie: 'Wala Kan Ala El-Bal',
  },
  {
    theater: 'VOX City Centre Almaza',
    hall: 'Hall 3',
    startTime: '18:30',
    movie: 'Matloub Aaeleyan',
  },
  { theater: 'VOX City Centre Almaza', hall: 'Hall 4', startTime: '19:45', movie: 'Naseeb' },
  {
    theater: 'VOX City Centre Almaza',
    hall: 'Hall 2',
    startTime: '20:30',
    movie: 'Wala Kan Ala El-Bal',
  },
  {
    theater: 'VOX City Centre Almaza',
    hall: 'Hall 1',
    startTime: '22:30',
    movie: 'Matloub Aaeleyan',
  },
  {
    theater: 'VOX City Centre Almaza',
    hall: 'Hall 2',
    startTime: '23:00',
    movie: 'Wala Kan Ala El-Bal',
  },
  {
    theater: 'VOX City Centre Almaza',
    hall: 'Hall 3',
    startTime: '23:30',
    movie: 'Matloub Aaeleyan',
  },
  { theater: 'City Stars Cinema', hall: 'Hall 1', startTime: '10:15', movie: 'Mahmoud El Tany' },
  { theater: 'City Stars Cinema', hall: 'Hall 2', startTime: '10:15', movie: 'Matloub Aaeleyan' },
  {
    theater: 'City Stars Cinema',
    hall: 'Hall 3',
    startTime: '10:15',
    movie: 'Wala Kan Ala El-Bal',
  },
  { theater: 'City Stars Cinema', hall: 'Hall 4', startTime: '10:15', movie: 'Naseeb' },
  { theater: 'City Stars Cinema', hall: 'Hall 1', startTime: '13:15', movie: 'Mahmoud El Tany' },
  { theater: 'City Stars Cinema', hall: 'Hall 2', startTime: '13:15', movie: 'Saqr w Kanarya' },
  { theater: 'City Stars Cinema', hall: 'Hall 3', startTime: '14:15', movie: 'Matloub Aaeleyan' },
  {
    theater: 'City Stars Cinema',
    hall: 'Hall 4',
    startTime: '14:15',
    movie: 'Shish Doo',
  },
  { theater: 'City Stars Cinema', hall: 'Hall 2', startTime: '16:00', movie: 'Mahmoud El Tany' },
  { theater: 'City Stars Cinema', hall: 'Hall 1', startTime: '16:15', movie: 'Matloub Aaeleyan' },
  { theater: 'City Stars Cinema', hall: 'Hall 3', startTime: '18:15', movie: 'Matloub Aaeleyan' },
  {
    theater: 'City Stars Cinema',
    hall: 'Hall 4',
    startTime: '18:15',
    movie: 'Wala Kan Ala El-Bal',
  },
  { theater: 'City Stars Cinema', hall: 'Hall 1', startTime: '19:00', movie: 'Mahmoud El Tany' },
  { theater: 'City Stars Cinema', hall: 'Hall 2', startTime: '19:00', movie: 'Saqr w Kanarya' },
  { theater: 'City Stars Cinema', hall: 'Hall 1', startTime: '22:00', movie: 'Mahmoud El Tany' },
  {
    theater: 'City Stars Cinema',
    hall: 'Hall 2',
    startTime: '22:00',
    movie: 'Khally Balak Min Nafsak',
  },
  { theater: 'City Stars Cinema', hall: 'Hall 3', startTime: '22:00', movie: 'Saqr w Kanarya' },
  { theater: 'City Stars Cinema', hall: 'Hall 4', startTime: '22:15', movie: 'Matloub Aaeleyan' },
  { theater: 'City Stars Cinema', hall: 'Hall 3', startTime: '00:30', movie: 'Mahmoud El Tany' },
  { theater: 'Cosmos Cinema', hall: 'Hall 1', startTime: '10:00', movie: 'Mahmoud El Tany' },
  { theater: 'Cosmos Cinema', hall: 'Hall 2', startTime: '10:00', movie: 'Matloub Aaeleyan' },
  { theater: 'Cosmos Cinema', hall: 'Hall 3', startTime: '10:00', movie: 'Red Flag' },
  { theater: 'Cosmos Cinema', hall: 'Hall 4', startTime: '10:00', movie: 'El Gawahergy' },
  { theater: 'Cosmos Cinema', hall: 'Hall 1', startTime: '13:00', movie: 'Shish Doo' },
  { theater: 'Cosmos Cinema', hall: 'Hall 2', startTime: '13:00', movie: 'Matloub Aaeleyan' },
  { theater: 'Cosmos Cinema', hall: 'Hall 3', startTime: '13:00', movie: 'Wala Kan Ala El-Bal' },
  {
    theater: 'Cosmos Cinema',
    hall: 'Hall 4',
    startTime: '13:00',
    movie: 'Khally Balak Min Nafsak',
  },
  { theater: 'Cosmos Cinema', hall: 'Hall 1', startTime: '18:00', movie: 'Mahmoud El Tany' },
  { theater: 'Cosmos Cinema', hall: 'Hall 2', startTime: '18:00', movie: 'Matloub Aaeleyan' },
  { theater: 'Cosmos Cinema', hall: 'Hall 3', startTime: '18:00', movie: 'Red Flag' },
  {
    theater: 'Cosmos Cinema',
    hall: 'Hall 4',
    startTime: '18:00',
    movie: 'Khally Balak Min Nafsak',
  },
  { theater: 'Cosmos Cinema', hall: 'Hall 1', startTime: '21:00', movie: 'Mahmoud El Tany' },
  { theater: 'Cosmos Cinema', hall: 'Hall 2', startTime: '21:00', movie: 'Matloub Aaeleyan' },
  { theater: 'Cosmos Cinema', hall: 'Hall 3', startTime: '21:00', movie: 'Wala Kan Ala El-Bal' },
  { theater: 'Cosmos Cinema', hall: 'Hall 4', startTime: '21:00', movie: 'El Gawahergy' },
  { theater: 'Cosmos Cinema', hall: 'Hall 1', startTime: '00:00', movie: 'Mahmoud El Tany' },
  { theater: 'Cosmos Cinema', hall: 'Hall 2', startTime: '00:00', movie: 'Matloub Aaeleyan' },
  { theater: 'Cosmos Cinema', hall: 'Hall 3', startTime: '00:00', movie: 'Wala Kan Ala El-Bal' },
  {
    theater: 'Cosmos Cinema',
    hall: 'Hall 4',
    startTime: '00:00',
    movie: 'Khally Balak Min Nafsak',
  },
  {
    theater: 'VOX Mall of Egypt',
    hall: 'Hall 4',
    startTime: '12:15',
    movie: 'Wala Kan Ala El-Bal',
  },
  { theater: 'VOX Mall of Egypt', hall: 'Hall 1', startTime: '12:20', movie: 'Matloub Aaeleyan' },
  { theater: 'VOX Mall of Egypt', hall: 'Hall 2', startTime: '13:30', movie: 'Matloub Aaeleyan' },
  {
    theater: 'VOX Mall of Egypt',
    hall: 'Hall 3',
    startTime: '14:00',
    movie: 'Red Flag',
  },
  {
    theater: 'VOX Mall of Egypt',
    hall: 'Hall 4',
    startTime: '14:30',
    movie: 'Wala Kan Ala El-Bal',
  },
  { theater: 'VOX Mall of Egypt', hall: 'Hall 1', startTime: '16:15', movie: 'Matloub Aaeleyan' },
  {
    theater: 'VOX Mall of Egypt',
    hall: 'Hall 2',
    startTime: '16:30',
    movie: 'Wala Kan Ala El-Bal',
  },
  {
    theater: 'VOX Mall of Egypt',
    hall: 'Hall 4',
    startTime: '16:45',
    movie: 'Wala Kan Ala El-Bal',
  },
  { theater: 'VOX Mall of Egypt', hall: 'Hall 1', startTime: '19:00', movie: 'Matloub Aaeleyan' },
  {
    theater: 'VOX Mall of Egypt',
    hall: 'Hall 2',
    startTime: '19:00',
    movie: 'Wala Kan Ala El-Bal',
  },
  {
    theater: 'VOX Mall of Egypt',
    hall: 'Hall 4',
    startTime: '19:00',
    movie: 'Wala Kan Ala El-Bal',
  },
  {
    theater: 'VOX Mall of Egypt',
    hall: 'Hall 4',
    startTime: '21:15',
    movie: 'Wala Kan Ala El-Bal',
  },
  {
    theater: 'VOX Mall of Egypt',
    hall: 'Hall 2',
    startTime: '21:30',
    movie: 'Wala Kan Ala El-Bal',
  },
  { theater: 'VOX Mall of Egypt', hall: 'Hall 1', startTime: '21:45', movie: 'Matloub Aaeleyan' },
  {
    theater: 'VOX Mall of Egypt',
    hall: 'Hall 4',
    startTime: '23:30',
    movie: 'Wala Kan Ala El-Bal',
  },
  {
    theater: 'VOX Mall of Egypt',
    hall: 'Hall 2',
    startTime: '00:00',
    movie: 'Wala Kan Ala El-Bal',
  },
  { theater: 'VOX Mall of Egypt', hall: 'Hall 3', startTime: '00:15', movie: 'Matloub Aaeleyan' },
];

export const EGYPT_2026_DATASET: SeedDataset = {
  name: 'egypt-2026',
  theaters: EGYPT_2026_THEATERS,
  people: EGYPT_2026_PEOPLE,
  movies: EGYPT_2026_MOVIES,
  showtimes: EGYPT_2026_SHOWTIMES,
};
