export const TEAMS=[
{name:"Flamengo",abbr:"FLA",shirt:"#c91524",shorts:"#171717",socks:"#c91524",trim:"#f5f5f5"},
{name:"Palmeiras",abbr:"PAL",shirt:"#087a43",shorts:"#087a43",socks:"#f5f5f5",trim:"#ffffff"},
{name:"Corinthians",abbr:"COR",shirt:"#f4f4f0",shorts:"#171717",socks:"#f4f4f0",trim:"#171717"},
{name:"São Paulo",abbr:"SAO",shirt:"#f5f5f5",shorts:"#171717",socks:"#f5f5f5",trim:"#d71920"},
{name:"Santos",abbr:"SAN",shirt:"#f5f5f0",shorts:"#171717",socks:"#f5f5f0",trim:"#171717"},
{name:"Grêmio",abbr:"GRE",shirt:"#299bd0",shorts:"#171717",socks:"#f5f5f5",trim:"#ffffff"},
{name:"Internacional",abbr:"INT",shirt:"#cf1727",shorts:"#f5f5f5",socks:"#cf1727",trim:"#ffffff"},
{name:"Atlético Mineiro",abbr:"CAM",shirt:"#171717",shorts:"#f5f5f5",socks:"#171717",trim:"#ffffff"},
{name:"Cruzeiro",abbr:"CRU",shirt:"#1769c2",shorts:"#1769c2",socks:"#f5f5f5",trim:"#ffffff"},
{name:"Botafogo",abbr:"BOT",shirt:"#171717",shorts:"#f5f5f5",socks:"#171717",trim:"#ffffff"},
{name:"Fluminense",abbr:"FLU",shirt:"#781b3b",shorts:"#087a43",socks:"#781b3b",trim:"#ffffff"},
{name:"Vasco",abbr:"VAS",shirt:"#171717",shorts:"#f5f5f5",socks:"#171717",trim:"#ffffff"}
];
export const teamByName=name=>TEAMS.find(t=>t.name===name)||TEAMS[0];