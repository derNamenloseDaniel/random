/* Every learnable map. Add a map here and it appears on the overview and in "Related maps"; a category appears once it has a map. See README.md. */
"use strict";
window.LEARN_CATALOG = {
  categories:[
    {id:"phone-codes", title:"Phone codes", what:"Tell the region from a phone number",
      why:"Shop signs, vans and adverts are full of phone numbers. If you know which area code belongs where, one number narrows a whole country down to a region.",
      steps:["Start with the first digits. That is a handful of big regions.", "Go on to the finer codes, all at once or one zone at a time.", "Repeat the quiz until a number makes you look at the right spot."]},
    {id:"road-signs", title:"Road signs", what:"Tell the state from a highway sign",
      why:"State and provincial highways have their own signs. One of them by the road tells you the state right away.",
      steps:["Learn the states first if you do not know where they are.", "Look through the signs on the map.", "Practise one kind of sign at a time, then all of them."]},
    {id:"highways", title:"Highways", what:"Find a road by its number",
      why:"The numbers follow a system. Knowing it, and the long roads, turns a road number into a line on the map.",
      steps:["Read how the numbers work. It takes a minute.", "Start with the main roads: Interstates in the USA, N roads in South Africa.", "Then add the smaller ones."]},
    {id:"regions", title:"States and regions", what:"Know where every state is",
      why:"Plates, signs and town names often give you a state or a district. That only helps if you can point to it.",
      steps:["Look at the map once.", "Play the quiz one region at a time.", "Finish with all of them."]}
  ],
  /* topic = name in "Related maps", store = prefix of the saved progress, modes = the levels of a map, first = the set a new learner starts with,
     colours = [hue, saturation] of each region in the small picture, the same as in the page. quiz = uses quiz.js, cc and trunk = for searching phone numbers */
  maps:[
    {key:"argentina-phone", cat:"phone-codes", topic:"Phone codes", country:"Argentina", place:"South America", cc:"54", trunk:"0", page:"learnable-phone-codes-argentina.html", store:"arcodes",
      colours:{11:[2,78], 22:[214,72], 23:[62,58], 24:[322,62], 26:[176,52], 28:[28,82], 29:[256,62], 33:[104,48], 34:[346,70], 35:[200,74], 36:[46,84], 37:[288,52], 38:[150,48]},
      note:"13 regions, then 82 finer ones.", modes:[{id:2, label:"2-digit", first:"all"}, {id:3, label:"3-digit", first:"all"}]},
    {key:"brazil-phone", quiz:true, cat:"phone-codes", topic:"Phone codes", country:"Brazil", place:"South America", cc:"55", trunk:"", page:"learnable-phone-codes-brazil.html", store:"brcodes",
      colours:{1:[214, 72], 2:[350, 70], 3:[46, 80], 4:[285, 50], 5:[24, 80], 6:[104, 46], 7:[186, 58], 8:[256, 58], 9:[322, 60]}, note:"9 zones, then all 67 area codes.", modes:[{id:"1", label:"1st digit", first:"all"}, {id:"2", label:"2 digits", first:"all"}]},
    {key:"mexico-phone", quiz:true, cat:"phone-codes", topic:"Phone codes", country:"Mexico", place:"North America", cc:"52", trunk:"", page:"learnable-phone-codes-mexico.html", store:"mxcodes",
      colours:{2:[214, 72], 3:[28, 82], 4:[104, 48], 5:[2, 78], 6:[256, 62], 7:[46, 84], 8:[322, 62], 9:[176, 52]}, note:"8 zones, then the first two digits.", modes:[{id:"1", label:"1st digit", first:"all"}, {id:"2", label:"2 digits", first:"all"}]},
    {key:"south-africa-phone", quiz:true, cat:"phone-codes", topic:"Phone codes", country:"South Africa", place:"Africa", cc:"27", trunk:"0", page:"learnable-phone-codes-south-africa.html", store:"zacodes",
      colours:{1:[150, 55], 2:[214, 72], 3:[350, 70], 4:[52, 85], 5:[25, 86]}, note:"5 zones, then all area codes.", modes:[{id:"1", label:"1st digit", first:"all"}, {id:"2", label:"Area codes", first:"all"}]},
    {key:"vietnam-phone", cat:"phone-codes", topic:"Phone codes", country:"Vietnam", place:"Asia", cc:"84", trunk:"0", page:"learnable-phone-codes-vietnam.html", store:"vncodes",
      colours:{20:[176,52], 21:[28,82], 22:[62,58], 23:[214,72], 24:[2,78], 25:[322,62], 26:[104,48], 27:[256,62], 28:[346,76], 29:[150,48]},
      note:"10 regions, then one code for each of the 63 old provinces.", modes:[{id:2, label:"2-digit", first:"all"}, {id:3, label:"3-digit", first:"all"}]},
    {key:"usa-highways", quiz:true, cat:"highways", topic:"Interstates and US highways", country:"USA", place:"North America", page:"learnable-highways-usa.html", store:"ushwy",
      colours:{}, note:"The long roads and how they are numbered.", modes:[{id:"is", label:"Interstates", first:"all"}, {id:"us", label:"US Highways", first:"all"}]},
    {key:"south-africa-highways", quiz:true, cat:"highways", topic:"National and regional roads", country:"South Africa", place:"Africa", page:"learnable-highways-south-africa.html", store:"zahwy",
      colours:{}, note:"Where the N and R roads run, with three quiz modes.", modes:[{id:"n", label:"National (N)", first:"all"}, {id:"r", label:"Regional (R)", first:"all"}, {id:"r3", label:"R, 3 digits", first:"all"}]},
    {key:"usa-states", quiz:true, cat:"regions", topic:"States", country:"USA", place:"North America", page:"learnable-states-usa.html", store:"usstates",
      colours:{south:[2, 72], pacific:[200, 72], mountain:[28, 80], newengland:[322, 60], midatlantic:[256, 60], midwest:[150, 48], plains:[52, 72]}, note:"All 50 states.", modes:[{id:"state", label:"States", first:"all"}]},
    {key:"canada-provinces", quiz:true, cat:"regions", topic:"Provinces", country:"Canada", place:"North America", page:"learnable-provinces-canada.html", store:"caprov",
      colours:{west:[28, 80], east:[214, 70], north:[150, 48]}, note:"10 provinces and 3 territories.", modes:[{id:"province", label:"Provinces", first:"all"}]},
    {key:"mexico-states", quiz:true, cat:"regions", topic:"States", country:"Mexico", place:"North America", page:"learnable-states-mexico.html", store:"mxstates",
      colours:{cn:[46, 84], nw:[28, 82], e:[200, 74], ne:[256, 62], w:[322, 62], s:[104, 48], c:[2, 78]}, note:"All 32 states.", modes:[{id:"state", label:"States", first:"all"}]},
    {key:"brazil-states", quiz:true, cat:"regions", topic:"States", country:"Brazil", place:"South America", page:"learnable-states-brazil.html", store:"brstates",
      colours:{n:[150, 48], ne:[32, 80], co:[285, 48], se:[214, 70], s:[350, 68]}, note:"26 states and the federal district.", modes:[{id:"state", label:"States", first:"all"}]},
    {key:"germany-states", quiz:true, cat:"regions", topic:"States", country:"Germany", place:"Europe", page:"learnable-states-germany.html", store:"destates",
      colours:{north:[214, 72], west:[32, 78], south:[120, 48], east:[305, 55]}, note:"The 16 Bundesländer.", modes:[{id:"state", label:"States", first:"all"}]},
    {key:"germany-districts", quiz:true, cat:"regions", topic:"Districts and plates", country:"Germany", place:"Europe", page:"learnable-districts-germany.html", store:"dekreise",
      colours:{SH:[200, 62], HH:[246, 62], NI:[222, 62], HB:[190, 62], NW:[22, 62], HE:[34, 62], RP:[44, 62], BW:[96, 62], BY:[136, 62], SL:[12, 62], BE:[340, 62], BB:[290, 62], MV:[210, 62], SN:[272, 62], ST:[312, 62], TH:[326, 62]}, note:"All Landkreise and cities with their number plates, state by state.", modes:[{id:"district", label:"Districts", first:"all"}]},
    {key:"austria-states", quiz:true, cat:"regions", topic:"States", country:"Austria", place:"Europe", page:"learnable-states-austria.html", store:"atstates",
      colours:{west:[32, 78], east:[305, 55], south:[120, 48]}, note:"The 9 Bundesländer.", modes:[{id:"state", label:"States", first:"all"}]},
    {key:"switzerland-cantons", quiz:true, cat:"regions", topic:"Cantons", country:"Switzerland", place:"Europe", page:"learnable-cantons-switzerland.html", store:"chkant",
      colours:{north:[46, 78], bi:[275, 55], centre:[22, 78], east:[346, 66], south:[120, 48], french:[214, 72]}, note:"All 26 cantons.", modes:[{id:"canton", label:"Cantons", first:"all"}]},
    {key:"vietnam-provinces", quiz:true, cat:"regions", topic:"Provinces", country:"Vietnam", place:"Asia", page:"learnable-provinces-vietnam.html", store:"vnprov",
      colours:{m:[28, 80], d:[62, 58], n:[214, 72], c:[322, 60], s:[150, 48]}, note:"The 34 provinces since the merger of 2025.", modes:[{id:"province", label:"Provinces", first:"all"}]}
  ],
  start:["usa-states", "argentina-phone", "usa-highways"], // offered to new visitors
  references:[] // pages without a quiz: {title, country, page, text}
};
