/* Everything the overview page shows. Add a map here and it appears; a category appears once it has a map. See README.md. */
"use strict";
window.LEARN_CATALOG = {
  categories:[
    {id:"phone-codes", title:"Phone codes", what:"Tell the region from a phone number",
      why:"Shop signs, vans and adverts are full of phone numbers. If you know which area code belongs where, one number narrows a whole country down to a region.",
      steps:["Start with 2 digits. That is a handful of big regions.", "Take the border tour to see where one code ends and the next begins.", "Go on to 3 digits, all at once or one zone at a time.", "Repeat the quiz on the road map, without borders."]}
  ],
  /* store = prefix of the saved progress, modes = the levels of a map, first = the set a new learner starts with,
     colours = [hue, saturation] of each 2-digit region, the same as in the page */
  maps:[
    {key:"argentina-phone", cat:"phone-codes", country:"Argentina", place:"South America", cc:"54", page:"learnable-phone-codes-argentina.html", store:"arcodes",
      colours:{11:[2,78], 22:[214,72], 23:[62,58], 24:[322,62], 26:[176,52], 28:[28,82], 29:[256,62], 33:[104,48], 34:[346,70], 35:[200,74], 36:[46,84], 37:[288,52], 38:[150,48]},
      note:"13 regions, then 82 finer ones.", modes:[{id:2, label:"2-digit", first:"all"}, {id:3, label:"3-digit", first:"all"}]},
    {key:"vietnam-phone", cat:"phone-codes", country:"Vietnam", place:"Asia", cc:"84", page:"learnable-phone-codes-vietnam.html", store:"vncodes",
      colours:{20:[176,52], 21:[28,82], 22:[62,58], 23:[214,72], 24:[2,78], 25:[322,62], 26:[104,48], 27:[256,62], 28:[346,76], 29:[150,48]},
      note:"10 regions, then one code for each of the 63 old provinces.", modes:[{id:2, label:"2-digit", first:"all"}, {id:3, label:"3-digit", first:"all"}]}
  ],
  references:[
    {title:"Vietnam provinces", page:"vietnam-provinces.html", text:"Today's 34 provinces with capital, abbreviation, phone codes and the old provinces they were made from."}
  ]
};
