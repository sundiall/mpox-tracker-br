export interface OfficialAlert {
  id: string;
  dataPublicacao: string; // YYYY-MM-DD
  orgaoEmissor: 'Ministério da Saúde' | 'Anvisa' | 'Fiocruz' | 'SES-RJ' | 'SES-SP' | 'OMS / OPAS' | 'Prefeitura de BH' | 'SMS-Rio' | 'SES-MG' | string;
  ufRelacionada: string; // 'Nacional' ou UF
  titulo: string;
  tipo: 'alerta_urgente' | 'disponibilidade_vacina' | 'nota_tecnica' | 'avanco_cientifico';
  resumo: string;
  linkOficial: string;
  categoria: 'Vigilância' | 'Imunização' | 'Pesquisa e Ensaios' | 'Epidemiologia';
}

export const officialAlerts: OfficialAlert[] = [
  {
    "id": "alert-mg-primeiros-casos-2026-11-30",
    "dataPublicacao": "2026-11-30",
    "orgaoEmissor": "G1",
    "ufRelacionada": "MG",
    "titulo": "Sul de MG registra os primeiros casos de Mpox em 2026",
    "tipo": "alerta_urgente",
    "resumo": "A região Sul de Minas Gerais confirmou os primeiros diagnósticos de mpox no ano de 2026, acendendo o alerta para a vigilância epidemiológica local.",
    "linkOficial": "https://news.google.com/rss/articles/CBMitgFBVV95cUxNU2FXS1dNQXlnMDkwY2o5NzBkeXAwbUwyek9HX0lmQ1B2bW5LaWkzUWNFWHJqRmdsSnNnYUhiOUIzdUpzbHE2ZW5EbFBKYjBUdzFjd2ZSNXVRWl85S1FtaVRZRGNiakZ3WEkteDJ6X3NOcVlvSTVwbUFhSXFpZFF0eEFhNXNlc0ItVkV1WXZYckpqWlowS3RtaWthX1FRS29pMFc5V09WYml0UmFmcFBHem5BRGctQdIBxAFBVV95cUxNa1Uwa2VTcXNGS0l0a2RHeWFKQUc0eDlqOVRJWUVLbW5GNkFKUmNoRUgzUWpuZm83c0thM1h5X1lBNnlabkRSLVJNSU1lS2lLcXRaRUJ3N0R1a1Q3WjhVYTdleTJic0lCV2ZiaERpeHl1NEdqZWx1M2JXQ1htekhKb1YzZXNRbEJNVTZiZ2J5dkZhNndhY2M5UHJoeWx0M3VYR3lwYVpyb2xUdlY0MnhDbWhFTkdQck1KTjB4R0dfeTIzdkMy?oc=5",
    "categoria": "Epidemiologia"
  },
  {
    "id": "alert-br-novembro-pico-2026-11-30",
    "dataPublicacao": "2026-11-30",
    "orgaoEmissor": "CNN Brasil",
    "ufRelacionada": "Nacional",
    "titulo": "Mpox no Brasil soma 901 casos em novembro e bate recorde de 2026",
    "tipo": "alerta_urgente",
    "resumo": "O Brasil registrou 901 novos casos de mpox apenas no mês de novembro de 2026, representando o dobro de todas as ocorrências acumuladas nos meses anteriores do ano.",
    "linkOficial": "https://news.google.com/rss/articles/CBMikwFBVV95cUxQU01fbW5aZmZmTU9jUXVNZjJmM1h3OWszeGk4QnA1bEtsNFhrcGE0dmo3dTNCdExRVV9kSmd6aEpIZkE4Mlo5RXNvZTVDZU5kNTdUQWRBaUs0dWdENndNTEo3cW50U2RwWFFyVlBrdURQVHdlRm1OaXBBbFlzQUZUcUhfc1YyVFNiMTRMQVVvTnQ5aTQ?oc=5",
    "categoria": "Epidemiologia"
  },
  {
    "id": "alert-usp-variante-avanco-2026-11-30",
    "dataPublicacao": "2026-11-30",
    "orgaoEmissor": "Jornal da USP",
    "ufRelacionada": "Nacional",
    "titulo": "Nova variante da Mpox avança pelo mundo, chega ao Brasil e acende alerta para casos graves",
    "tipo": "nota_tecnica",
    "resumo": "Estudos e análises divulgados pelo Jornal da USP apontam que a circulação de uma nova variante da mpox no país reforça a necessidade de vigilância genômica e atenção para quadros clínicos de maior gravidade.",
    "linkOficial": "https://news.google.com/rss/articles/CBMiwgFBVV95cUxOeGZXMDJ5QkNkU3ZVVzNPckRmcG16WHg2bk4zTVF2d3daRXg0RmtlSVZpeUVYd2NKMU4xSEw4OWdBbXh2WGtaU1laY1ZBUS1oazBwOGp6WGxla0JBMURMWjNaUlBHWkpXZm9ac2xoRGR4OGJpak83U2wxR0xPbTQzZjFxeVh0MHNOc1J6WGh4bDJIYmNpUmJEdmhBdUlFcnlkdTBDeVB4UTNNZ2ZnSE83T1dOeGZwTHBlUnZ6X3Eyek93Zw?oc=5",
    "categoria": "Vigilância"
  },
  {
    "id": "alert-df-recebe-doses-2026-11-27",
    "dataPublicacao": "2026-11-27",
    "orgaoEmissor": "Metrópoles",
    "ufRelacionada": "DF",
    "titulo": "DF recebe 250 doses de vacina contra mpox; número de casos chega a 78",
    "tipo": "disponibilidade_vacina",
    "resumo": "O Distrito Federal recebeu um novo lote com 250 doses do imunizante contra a mpox para atendimento aos grupos prioritários, enquanto os casos confirmados na capital federal atingiram a marca de 78.",
    "linkOficial": "https://news.google.com/rss/articles/CBMisgFBVV95cUxPZjJsSmQycGtNM0RhQ1ZVeFFsVWtQM0h4RUlfQTZhZnhqckxXVk5VaDB2MlRKeHFpcVVwT0hRaWs0dm5wd2JqU2tYdTBiazMxMHRWRDdidXREM1Q1bkZMbUhITE10dDZWZU5HRk9nOWVYRF9YYl81ZXc4djdXQTNLdVlSN0tVTXZUcUgwaFdkbmJ5bTUxODNhNzkwZlB2QTkxcURvSW1kUk9FYURaOXZWV21R?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-26-rn-inicia-vacina-o-contra-mpox-com-doses",
    "dataPublicacao": "2026-11-26",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "RN inicia vacinação contra mpox com doses destinadas a grupos específicos - Portal Diário do RN",
    "tipo": "disponibilidade_vacina",
    "resumo": "RN inicia vacinação contra mpox com doses destinadas a grupos específicos  Portal Diário do RN",
    "linkOficial": "https://news.google.com/rss/articles/CBMiogFBVV95cUxOZ3Z6elpjdXBvX1R0eWxNbmZEbDYxMnpNeTlXaUExUmVXbDZxX2hzLXZhY2k2N05QVVZ4T0o1U21WWmswRXFULVM5QmVONUxrUTRZWHF0RUJWZWJROUJVZDNTeE9tV1JRV0JSQUc2V1lNZzJIUkxMdGNjemNrdnpQVXJkaHRTRnZIU1dOSGh1SFNRZE0taHJhelltci0yRl9nVVE?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-inicia-vacinacao-2026-11-25",
    "dataPublicacao": "2026-11-25",
    "orgaoEmissor": "VEJA",
    "ufRelacionada": "SP",
    "titulo": "Mpox: número de casos passa de 1 500 no Brasil e São Paulo inicia vacinação com novas doses",
    "tipo": "disponibilidade_vacina",
    "resumo": "Com o total de casos ultrapassando 1.500 no país, o estado de São Paulo deu início à distribuição e aplicação de novas doses da vacina contra a mpox na rede de referência.",
    "linkOficial": "https://news.google.com/rss/articles/CBMiwAFBVV95cUxPS3RNR2xIakQ1YkFwazNKMXBrbldRN09heVZheTR0NmVXQXJXUzRyMG5qZmMyeWNITG05U2NVNmhia1VJRmQ3WFh3QjJvQWhveWQzbnBBSzkxQlY0Q1NCOFFpc1QzeTdEendDUVhkYS1PNkNOQV93OEFsbkg2OENJODRHNElaZkR0dlJidDR2M1l0NkZYbnI1S2FVZGtlaHVvbDNIcGg3SzdacjBfV3VHZ1VEOS1lRTNEODJSVkdpWGs?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-25-mpox-minist-rio-da-sa-de-anuncia-novas-d",
    "dataPublicacao": "2026-11-25",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Mpox: Ministério da Saúde anuncia novas doses da vacina para o Rio - O Dia",
    "tipo": "disponibilidade_vacina",
    "resumo": "Mpox: Ministério da Saúde anuncia novas doses da vacina para o Rio  O Dia",
    "linkOficial": "https://news.google.com/rss/articles/CBMiywFBVV95cUxOcW92RkFSOXVuS19YSkZGWXF0cXR1cFRNMlo5MmRJSDRiSmkwa1BHMUQ0a1JGUTlTWlgwbVlIekxkb0pMSkI5T09aMkxVU1Vpb3N0dlBsd3lwcTRZazg0QnlTODZ4VFhMX19VVGIteG9tUXpvQS1naW52SXVuY1NERks4UTF1MWZxcy1RMFNQVXNtWXZna1lPSkdyM2VpYkhITERXUHB5YXpkVWs5Q0JWU21jY3RRaGRUOG1HeDFxdmlJbkl1TmhZUERCZ9IB0AFBVV95cUxNQnZFNkFvbFI5alJNZkN0a18zUEJkR1Jadnh5b1ZISE5ocklLTHMwbzJmNHBaemJsVDFnenNsSDJ1dUM1eEZxX2dHZXRGcFowSDBsVDhRODd3VllPOGVEUE9ZVkVpNWNKT3JEU2daZWNZakFnak1JcEVZbnhXYlp0aHVqQnhSR1JnRVM1MjAwQzFvdFlDRk1pa29WVEZ1a3NyZVk3VG1CSXBJcnlUa01UUjRCQjJid1diNGZGYUZuTFdyMjdBNjVFUDJjX0xpR3ha?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-25-rio-recebe-nesta-semana-novas-doses",
    "dataPublicacao": "2026-11-25",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Rio recebe nesta semana novas doses de vacina contra a mpox - Poder360",
    "tipo": "disponibilidade_vacina",
    "resumo": "Rio recebe nesta semana novas doses de vacina contra a mpox  Poder360",
    "linkOficial": "https://news.google.com/rss/articles/CBMiogFBVV95cUxQalBaM1VNVnBEU3hyYTFUV2JfNXhhN05MdDNSNXEySHRWT0ZxQkVUYlp3X2lGRWJDQzFaS1EtMVBnci05NUNPLUdxOEVmX1BSWjBwQlR0OUstcEtMNnlXbDJzMWFxZjNxbUt3ZUg0SG1oWHJQQXM2ZWhXU0VXLUhwam1xdk5LSzB3bnp1aGJxSVFPUHdQVFZUTnNSRjBRTWMtZHc?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-2026-11-25-s-o-paulo-recebe-mil-doses-da-vacina-con",
    "dataPublicacao": "2026-11-25",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "São Paulo recebe mil doses da vacina contra a mpox; veja quem pode tomar - Estadão",
    "tipo": "disponibilidade_vacina",
    "resumo": "São Paulo recebe mil doses da vacina contra a mpox; veja quem pode tomar  Estadão",
    "linkOficial": "https://news.google.com/rss/articles/CBMiuwFBVV95cUxQWFktaG85MWhkbTRMRFhFaTQtOUdVMTBQa2ZBVER3bk91UUNBLVZLZVRtR09KYlJ5UEF6cHZXZ0IySVliOTZIQWIwcWhyamptQUNlSlhQMkFJYVhSSnFtYThPNG1ZelE0TEg2Vy1fZDczS2UxNGktbG5DaklObEhQd2FuTnlIb0djc0JxUGxGMmxwcEpmb1ZnaDVTV3M4N0xGbVI5Y0lRMkhKZlViaUFaM2lqdVRoZTAtUU9z?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-2026-11-25-mpox-n-mero-de-casos-passa-de-1-500-no-b",
    "dataPublicacao": "2026-11-25",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "Mpox: número de casos passa de 1 500 no Brasil e São Paulo inicia vacinação com novas doses - VEJA",
    "tipo": "disponibilidade_vacina",
    "resumo": "Mpox: número de casos passa de 1 500 no Brasil e São Paulo inicia vacinação com novas doses  VEJA",
    "linkOficial": "https://news.google.com/rss/articles/CBMiwAFBVV95cUxPS3RNR2xIakQ1YkFwazNKMXBrbldRN09heVZheTR0NmVXQXJXUzRyMG5qZmMyeWNITG05U2NVNmhia1VJRmQ3WFh3QjJvQWhveWQzbnBBSzkxQlY0Q1NCOFFpc1QzeTdEendDUVhkYS1PNkNOQV93OEFsbkg2OENJODRHNElaZkR0dlJidDR2M1l0NkZYbnI1S2FVZGtlaHVvbDNIcGg3SzdacjBfV3VHZ1VEOS1lRTNEODJSVkdpWGs?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-25-rio-recebe-novo-lote-da-vacina-contra-mp",
    "dataPublicacao": "2026-11-25",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Rio recebe novo lote da vacina contra mpox para grupos de risco - Povo na Rua",
    "tipo": "disponibilidade_vacina",
    "resumo": "Rio recebe novo lote da vacina contra mpox para grupos de risco  Povo na Rua",
    "linkOficial": "https://news.google.com/rss/articles/CBMigwFBVV95cUxNQVEzMHZkUVp1YnJkMDZxSjNib3hqTVRXbzlBRnFrZ1NESGQ0NEpnNnhFd3IzYnVwY0xJZ0ttcXNjWmppTU83NXN1VGQxTUlkRGprVnNrVC1QXzZncXhqaGY2c003NTd1bzQzMlJmT3Z2VFY1MHpQYUtCdHVUako4eWdfZw?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-25-rio-de-janeiro-retoma-vacina-o-contra-a",
    "dataPublicacao": "2026-11-25",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Rio de Janeiro retoma vacinação contra a mpox nesta semana com chegada de novas doses para segunda aplicação - Fato Paulista",
    "tipo": "disponibilidade_vacina",
    "resumo": "Rio de Janeiro retoma vacinação contra a mpox nesta semana com chegada de novas doses para segunda aplicação  Fato Paulista",
    "linkOficial": "https://news.google.com/rss/articles/CBMifkFVX3lxTE13OWMzektQSDhIYVZjRjZ0TjJ3cEFDbFp0NEpPVUh2MjZXSnpwSVJYT2sxcVJ3VHpzb0pubzh6Z0gyX25wMmNiVkg5QzBuYUczVk5xUFhpTjhqcGRxM0w4VXpLZTN6TFVEMVY2cWwycnJYWmNlay1ERWt6a0hDdw?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-25-rio-recebe-nesta-semana-novas-doses-de-v",
    "dataPublicacao": "2026-11-25",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Rio recebe nesta semana novas doses de vacina contra a mpox - Agência Brasil",
    "tipo": "disponibilidade_vacina",
    "resumo": "Rio recebe nesta semana novas doses de vacina contra a mpox  Agência Brasil",
    "linkOficial": "https://news.google.com/rss/articles/CBMisgFBVV95cUxOWDJWaHFiVFV1QTc2b0xaUHFhNnBhUVZxZmpVa1lrcU05UTNxdDF5bkl2V1RGX1E3cTBGQkY2NnlGaGhrb0ZndUpSSVZQTW1Td0RJQ0k3SE5BZjBjbmloR09XeEtWTFgzWERGT2VTcFpEbkhSWXlnZy0yZTA2ZVE3N3RCTnlTRktyYlNwZFVKdjV3Rk1WVkZoRmNORUxrb1FpVVJXSDA3em0xTGpieWdYWlln?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-25-rio-recebe-nesta-semana-novas-doses",
    "dataPublicacao": "2026-11-25",
    "orgaoEmissor": "SMS-Rio",
    "ufRelacionada": "RJ",
    "titulo": "Rio recebe nesta semana novas doses de vacina contra a mpox",
    "tipo": "alerta_urgente",
    "resumo": "A Secretaria Municipal de Saúde (SMS) do Rio informou que mais de 8 mil pessoas foram vacinadas contra a mpox com todas as doses enviadas pelo Ministério da Saúde desde a retomada da imunização no dia 6 de novembro. No momento, os estoques da vacina no município estão esgotados.\n\nEm nota, o Ministér",
    "linkOficial": "https://agenciabrasil.ebc.com.br/saude/noticia/2026-11/rio-recebe-nesta-semana-novas-doses-de-vacina-contra-mpox",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-24-vacina-contra-mpox-acaba-no-rio-ap-s-8-m",
    "dataPublicacao": "2026-11-24",
    "orgaoEmissor": "SMS-Rio",
    "ufRelacionada": "RJ",
    "titulo": "Vacina contra mpox acaba no Rio após 8 mil doses e postos param - Prensa Mercosur",
    "tipo": "alerta_urgente",
    "resumo": "Vacina contra mpox acaba no Rio após 8 mil doses e postos param  Prensa Mercosur",
    "linkOficial": "https://news.google.com/rss/articles/CBMipAFBVV95cUxOUnZZRUFzelNNakRvMnlLLUppQ05Yd05mVXk2WGp2RENXWUFCVUhkWHNZcmRtR3J3bGlMMnNYRWNsOXViRkNiUXBSRk5GOTJfLU9YclZDODdvb2ZST2lqWFk3anpKN2VhNGEtQWowaW5Bc0ViRmFKamN0YlhMbmNMRXVEcmY3RkhqRm5aMkU1akFnNVY5eW5CX21YU3IwREh4SVhuaA?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-24-rio-de-janeiro-suspende-vacina-o-co",
    "dataPublicacao": "2026-11-24",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Rio de Janeiro suspende vacinação contra Mpox por falta de doses - Agência Brasil",
    "tipo": "alerta_urgente",
    "resumo": "Rio de Janeiro suspende vacinação contra Mpox por falta de doses  Agência Brasil",
    "linkOficial": "https://news.google.com/rss/articles/CBMi1gFBVV95cUxPTmg3d3B6YWVOb0NiWGNoZTI0YnRhOE1FWDFoMHppWWgyLXpfTjF1T2RqSlVtWG45bjYxTDVpeTlZakdldHhfX1FlWWZURXdDdER4TjBQZFlNajBkZ1U0UFZTdC1LOEZxdWxDWEpyNFZYNDVGbS0welJST1NIQjF6dGthd2tQQmRFU2JHRGVfbllzcW1kazNGM25nZVVFTC1rak5KTXQwMkVmelV2a0RSOEVIUExvTUNwZVNweFBpQWl4U05WelhJRE1udGZVYTkwRUtvRmd3?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-24-rio-de-janeiro-suspende-vacina-o-contra",
    "dataPublicacao": "2026-11-24",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Rio de Janeiro suspende vacinação contra Mpox por falta de doses - EBC - Empresa Brasil de Comunicação",
    "tipo": "alerta_urgente",
    "resumo": "Rio de Janeiro suspende vacinação contra Mpox por falta de doses EBC - Empresa Brasil de Comunicação",
    "linkOficial": "https://news.google.com/rss/articles/CBMi1gFBVV95cUxPTmg3d3B6YWVOb0NiWGNoZTI0YnRhOE1FWDFoMHppWWgyLXpfTjF1T2RqSlVtWG45bjYxTDVpeTlZakdldHhfX1FlWWZURXdDdER4TjBQZFlNajBkZ1U0UFZTdC1LOEZxdWxDWEpyNFZYNDVGbS0welJST1NIQjF6dGthd2tQQmRFU2JHRGVfbllzcW1kazNGM25nZVVFTC1rak5KTXQwMkVmelV2a0RSOEVIUExvTUNwZVNweFBpQWl4U05WelhJRE1udGZVYTkwRUtvRmd3?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-2026-11-24-s-o-paulo-inicia-vacina-o-contra-mp",
    "dataPublicacao": "2026-11-24",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "São Paulo inicia vacinação contra Mpox para grupos prioritários",
    "tipo": "disponibilidade_vacina",
    "resumo": "O estado de São Paulo iniciou a aplicação e distribuição de novas doses da vacina contra mpox em centros de referência e unidades especializadas para o público elegível.",
    "linkOficial": "https://news.google.com/rss/articles/CBMipAFBVV95cUxOZGlHRGtmTGdsY2t6cTF2YkFuenRTbHZwVXdJd2RNZWEyMExjUS1QX0hZY3ptTWlyWE5ld0pxVFJQQ1ZfVThuQU5HczlSMDdOSj9kUGpfZFV2NUtZRUlCYk9RNjlpdWJpcUw3ZnNMN1kyam5PTVRLRjA4M3lSbDRlTF9CMGhGN2ZzNVpucG9qejc2Z0kzODRUQ25qX1lGOGxxSjJhTw?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-inicio-vacinacao-2026-11-24",
    "dataPublicacao": "2026-11-24",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "São Paulo começa vacinação contra Mpox para grupos prioritários",
    "tipo": "disponibilidade_vacina",
    "resumo": "O estado de São Paulo iniciou a aplicação e distribuição de novas doses da vacina contra mpox voltada para os grupos prioritários definidos pelo Ministério da Saúde.",
    "linkOficial": "https://news.google.com/rss/articles/CBMipAFBVV95cUxOZGlHRGtmTGdsY2t6cTF2YkFuenRTbHZwVXdJd2RNZWEyMExjUS1QX0hZY3ptTWlyWE5ld0pxVFJQQ1ZfVThuQU5HczlSMDdOSm9kUGpfZFV2NUtZRUlCYk9RNjlpdWJpcUw3ZnNMN1kyam5PTVRLRjA4M3lSbDRlTF9CMGhGN2ZzNVpucG9qejc2Z0kzODRUQ25qX1lGOGxxSjJhTw?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-suspensao-2026-11-24",
    "dataPublicacao": "2026-11-24",
    "orgaoEmissor": "SMS-Rio",
    "ufRelacionada": "RJ",
    "titulo": "Rio de Janeiro suspende vacinação contra Mpox por falta de doses",
    "tipo": "alerta_urgente",
    "resumo": "Após esgotar o lote inicial de 8 mil doses, a aplicação da vacina contra mpox foi temporariamente suspensa nos postos e centros de referência do Rio de Janeiro até nova distribuição.",
    "linkOficial": "https://news.google.com/rss/articles/CBMi1gFBVV95cUxPTmg3d3B6YWVOb0NiWGNoZTI0YnRhOE1FWDFoMHppWWgyLXpfTjF1T2RqSlVtWG45bjYxTDVpeTlZakdldHhfX1FlWWZURXdDdER4TjBQZFlNajBkZ1U0UFZTdC1LOEZxdWxDWEpyNFZYNDVGbS0welJST1NIQjF6dGthd2tQQmRFU2JHRGVfbllzcW1kazNGM25nZVVFTC1rak5KTXQwMkVmelV2a0RSOEVIUExvTUNwZVNweFBpQWl4U05WelhJRE1udGZVYTkwRUtvRmd3?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-23-mpox-prefeitura-do-rio-suspende-vacina-o",
    "dataPublicacao": "2026-11-23",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Mpox: Prefeitura do Rio suspende vacinação - O GLOBO",
    "tipo": "alerta_urgente",
    "resumo": "Mpox: Prefeitura do Rio suspende vacinação  O GLOBO",
    "linkOficial": "https://news.google.com/rss/articles/CBMi3gFBVV95cUxOdDZ2LU56ZDQ4d2o3eWpSUVZlaUJ4M0ttX1dQcVJvN004aFdxR2dmRkM5Z0cyZHJyOUN1bnltd01lRGRIb2ZfeEVTTjBaOUUtMFVDdG41MVdZdks2OHJRLWJ6ZGdqV1FyT2VwUHgzN2JoU2xpdmpWZkE2VXVjcE5xU0hGbzVRVzcxbEtzMi13Q0l1WHVTSlU0bUNadkJSaE1ReG1oaU9XTmVqOWFrWF9HbjU5Qk8yRnZuTHhnejQ2Y0VQRW9ORllkZFF2dWNhZUZsMWt1Qk5DQll6ZXNhX0HSAewBQVVfeXFMUDhlNko0bjVDd2ZrN3YzV0ZPS0NPZGdEcFBjUHhsa0RKX04zWVFKbllvWGpBUmxkYUp4aUtqY3JlUDAzTHdRN0hxUnB5eFFiLXU5VnRHa0hhekNVM1FuRVR2aUZpeFowMF9FNE9jaTZxRG9rVzRuNkR6WEFVT1JwaE9KakZYWEZGYWxDeGp3b1hyYTVWTW5KMEgtTkZSQzNXS3BPY1RnYTl2Z3pOSzhCSUtyUVh5YnBpWmMxOUxmVTNrekF3RVJYZ0RSek10VFlUSlVCYTNuUkdzckNwWEhyVTh4elhNeFlLc0x6eEw?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-23-vacina-contra-mpox-acaba-no-rio-ap-s-8-m",
    "dataPublicacao": "2026-11-23",
    "orgaoEmissor": "SMS-Rio",
    "ufRelacionada": "RJ",
    "titulo": "Vacina contra mpox acaba no Rio após 8 mil doses e postos param - Povo na Rua",
    "tipo": "alerta_urgente",
    "resumo": "Vacina contra mpox acaba no Rio após 8 mil doses e postos param Povo na Rua",
    "linkOficial": "https://news.google.com/rss/articles/CBMif0FVX3lxTE92ODNoYXJXWTlxbHYyQTZ1Z0JBSzVZTFBPV2RmVE50NTZhajVOODNndG42Ul9wRXNxSGsyTTFVQk1WeVRlc19FSnB5eXU1OW1yeHgyczlWQlJTdkVNUU1nc1Z4R2pCMEtwSWtUY0VDTlJuaU5aZ3lMeExkNl9rSnM?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-2026-11-19-s-o-paulo-recebe-mil-doses-de-vacina-con",
    "dataPublicacao": "2026-11-19",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "São Paulo recebe mil doses de vacina contra mpox; veja quem pode tomar - ncnews.com.br",
    "tipo": "disponibilidade_vacina",
    "resumo": "São Paulo recebe mil doses de vacina contra mpox; veja quem pode tomar  ncnews.com.br",
    "linkOficial": "https://news.google.com/rss/articles/CBMifEFVX3lxTE9FcnNSQXZRSFZ3WGN0cFY4SS1mbGtWT0JaNm82VzM2YlRaM3FJNjl5bzF4alpIaHEwVUNwR09hdzFZemkyOHo0X0dsX2FPM0hNWnc4LUQ4Q0UzbVh5RWIyNHo2SUVDRDVyTGJETXR5ZGk2aXVDblBnM3gyXy0?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-2026-11-19-vacina-contra-mpox-s-o-paulo-recebe-novo",
    "dataPublicacao": "2026-11-19",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "Vacina contra mpox: São Paulo recebe novo lote de doses - Amazonas1",
    "tipo": "disponibilidade_vacina",
    "resumo": "Vacina contra mpox: São Paulo recebe novo lote de doses Amazonas1",
    "linkOficial": "https://news.google.com/rss/articles/CBMihwFBVV95cUxPN0Zhd0M0NU9oTUUtOV9HSzRRb2dwekZyN3VIMjUtOUVXOFBlckdZanF1a1czWmtmNjFhV1JZNUVnT3VSZkFhVWRPVVdOTDlnU3lRbVZ1WGhtOTV1c1dKMnQyNUk1clJiY2U5NjR1LVJtMWJVLWVWajJzN1lYNlpKUnFzT2ptTTQ?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-19-rio-de-janeiro-recebe-mais-mil-frascos-d",
    "dataPublicacao": "2026-11-19",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Rio de Janeiro recebe mais mil frascos de vacina contra Mpox - CNN Brasil",
    "tipo": "disponibilidade_vacina",
    "resumo": "Rio de Janeiro recebe mais mil frascos de vacina contra Mpox CNN Brasil",
    "linkOficial": "https://news.google.com/rss/articles/CBMirwFBVV95cUxPa2U2T3V4YkdIRFpsSi1RMmRlX1M4NnpUOVNuVUo3Y1lybGlhWHRBVkdvcjFnVVhsdW9OV2pHMWxrQUZUN2xodUtUMGFOcWIzYnRXSjJtMVViT3FNQmlWZEY2T09nQ3lVUmVMN05qVEpCWUVDNFpWdDF2bUotd1dDRGlTemxoRk85SkFaeTk4ZEJGaTFpSW82cXhVamNXandBQkd4Ry1NMjhLb0lFVnNJ?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-tier1-rede-referencia-2026-11-19",
    "dataPublicacao": "2026-11-19",
    "orgaoEmissor": "Ministério da Saúde",
    "ufRelacionada": "Nacional",
    "titulo": "Mapeamento oficial: Rede de CRIEs e polos estratégicos para vacinação de Mpox em estados prioritários (Tier 1)",
    "tipo": "nota_tecnica",
    "resumo": "A plataforma incorporou a rede oficial de Centros de Referência para Imunobiológicos Especiais (CRIEs) e ambulatórios de IST/PrEP em 7 estados de alta prioridade (Ceará, Distrito Federal, Santa Catarina, Paraná, Rio Grande do Sul, Pernambuco e Rondônia). As unidades estão estruturadas para aplicação por regulação e agendamento nominal conforme critérios técnicos do PNI/SVSA.",
    "linkOficial": "https://www.gov.br/saude/pt-br/composicao/svsa/cnie/painel-mpox",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-reabastecimento-2026-11-19",
    "dataPublicacao": "2026-11-19",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Rio de Janeiro retoma vacinação contra Mpox em 3 Super Centros após reabastecimento com 1.000 frascos",
    "tipo": "disponibilidade_vacina",
    "resumo": "O Ministério da Saúde enviou remessa emergencial com 1.000 frascos de vacina MVA-BN (potencial de até 5.000 doses fracionadas de 0,1 mL) à capital fluminense. A vacinação foi retomada nos Super Centros Cariocas de Botafogo, Shopping Nova América (Zona Norte) e ParkShopping Campo Grande (Zona Oeste) para usuários de PrEP e pessoas vivendo com HIV com CD4 < 200.",
    "linkOficial": "https://prefeitura.rio/saude",
    "categoria": "Imunização"
  },
  {
    "id": "alert-bh-ampliacao-2026-11-19",
    "dataPublicacao": "2026-11-19",
    "orgaoEmissor": "Prefeitura de BH",
    "ufRelacionada": "MG",
    "titulo": "Prefeitura de Belo Horizonte amplia vacinação contra Mpox nesta quinta-feira (19/11) e anuncia expansão para 30/11",
    "tipo": "disponibilidade_vacina",
    "resumo": "A Secretaria Municipal de Saúde de BH disponibilizou doses da vacina MVA-BN em 5 serviços de referência (Hospital Eduardo de Menezes, URS Centro-Sul, CTA/SAE Sagrada Família, CTR Orestes Diniz e CRIE Hospital Odilon Behrens). A imunização atende usuários de PrEP, PVHA com CD4 < 200 e laboratoristas a partir de 19/11, e será estendida a todas as pessoas com HIV/Aids a partir de 30/11.",
    "linkOficial": "https://prefeitura.pbh.gov.br/noticias",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-novas-doses-2026-11-19",
    "dataPublicacao": "2026-11-19",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "São Paulo recebe 1.000 novas doses de vacina contra Mpox e abastece rede de SAEs e Centros de Referência",
    "tipo": "disponibilidade_vacina",
    "resumo": "O estado e município de São Paulo receberam novo lote federal com 1.000 doses da vacina MVA-BN. A distribuição contempla a rede de Serviços de Atenção Especializada (SAEs Campos Elíseos, Lapa, Santana, Butantã, Santo Amaro, Ipiranga, Cidade Líder II) e CRIEs para usuários de PrEP em acompanhamento e PVHA elegíveis.",
    "linkOficial": "https://www.saude.sp.gov.br",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-18-rio-recebe-mil-frascos-de-vacina-de-mpox",
    "dataPublicacao": "2026-11-18",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Rio recebe mil frascos de vacina de mpox para 5 mil doses - Povo na Rua",
    "tipo": "disponibilidade_vacina",
    "resumo": "Rio recebe mil frascos de vacina de mpox para 5 mil doses  Povo na Rua",
    "linkOficial": "https://news.google.com/rss/articles/CBMifkFVX3lxTE01UDc5N29URFlWQTdrR192a21pSnpOZnRNV2pOT1ZzNUNCb3VpZDVuaEpDRkt2Vmc3cVFTOGpaSzVfZUtRN0tPbnJfa3J5NmJSdlkwT296QUR5ZGE1M0J2al96MVU3cTVmdVJNNUZzYUFMVHoyRHpnbDczeTBtZw?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-18-minist-rio-da-sa-de-envia-ao-munic",
    "dataPublicacao": "2026-11-18",
    "orgaoEmissor": "SMS-Rio",
    "ufRelacionada": "RJ",
    "titulo": "Ministério da Saúde envia ao município do Rio mais mil frascos de vacina contra mpox - GOV.BR",
    "tipo": "disponibilidade_vacina",
    "resumo": "Ministério da Saúde envia ao município do Rio mais mil frascos de vacina contra mpox  GOV.BR",
    "linkOficial": "https://news.google.com/rss/articles/CBMi4AFBVV95cUxQbl9qdXR0TUdTNkZIT2JIU0dOeEd5Y1VDSE5YZ0pZaGhHWTVWNFFtMEdYS2pDQXFTWURiRkh4TEdHaHd5Z19tWDRtSmYtRnBhR0VFZkJLNWdua1U0WUUta2RER0Vma25vV0lkb3RDNU1pdG5UU0ZUNER2WHM1dFRNdFhjUE1uQTJNeFNkTl9WSHR2YzVVTl9naVJJSDRIZFFvNnZxY3JuOFAwRklNdGVLZlFjXzZJbFU2cWxnMUVEcEhaNUkxQ2w0cVoxZE1OSDFiOFpuNGtobHphVllkNVhsTw?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-18-s-o-paulo-recebe-mil-novas-doses-de-vaci",
    "dataPublicacao": "2026-11-18",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "São Paulo recebe mil novas doses de vacina contra a mpox - Diário Carioca",
    "tipo": "disponibilidade_vacina",
    "resumo": "São Paulo recebe mil novas doses de vacina contra a mpox  Diário Carioca",
    "linkOficial": "https://news.google.com/rss/articles/CBMiiwFBVV95cUxNU0RGOXB1N0VFV25fNVJIektkV25FLUp4MmhlR0EwRTZ3Z1kyM2xDNFZDSmpZckU5Zjc3WFBBUGdjVEo1YWllSkQxWTlzS2pSTFlMRFQwRng4dTJmc3VmZWxsdENad1V1ZXZwZ01PZmpuMVkwb3RGbk40Zk9uVlJJUVN3UWNyaWIwc2l3?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-2026-11-18-18-11-2026-s-o-paulo-recebe-mil-novas-do",
    "dataPublicacao": "2026-11-18",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "18/11/2026 - São Paulo recebe mil novas doses da vacina contra a Mpox - Secretaria de Estado da Saúde de São Paulo",
    "tipo": "disponibilidade_vacina",
    "resumo": "18/11/2026 - São Paulo recebe mil novas doses da vacina contra a Mpox Secretaria de Estado da Saúde de São Paulo",
    "linkOficial": "https://news.google.com/rss/articles/CBMi0AFBVV95cUxORkFocy1paUFwNWpCNXJJcTR3YWxYSTRqajk4QWxKa3VZS0lYa2RwbXVhWllYQ0dZY1NXWjYzT2JNWGJFeXlfSmh1dVFiR21ZYlVWQnB4bkJMX3ZCbG5yWGllZTZuRk5TM2x1bU1EVzdELTE0aEJyV2RyempMV3NVb2J5Q21ja3p3dzZXd1NsM3F0UU1ua2Y0VlZrZmJleHFYSzVqalNTT0N0RGloZWpsc2ZNUzZqaW1CVmlGeUN3UGM4THF2TXVoZlFydU1oSkJK?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-2026-11-18-sp-ganha-novas-doses-da-vacina-contra-a",
    "dataPublicacao": "2026-11-18",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "SP ganha novas doses da vacina contra a mpox; saiba quem pode receber - Agência Brasil",
    "tipo": "disponibilidade_vacina",
    "resumo": "SP ganha novas doses da vacina contra a mpox; saiba quem pode receber Agência Brasil",
    "linkOficial": "https://news.google.com/rss/articles/CBMivwFBVV95cUxQcmM2MDJIeG5QQ2ttVXJYTXlTUWZXeWFKWWJaMjREWTZQNGRELXBGZ201OEFULUVzQWJ6V0V3Ynhad2RJWjBiNDRrMnNDVjZ0SjI2eXdrVFRqaEQtVHJYZERDd1pkakJlcmRpWHFRaXZIUndVal9UVmtrN2xxTlVJcy10S2toQloxU0p5Rzg2eUZHaTVMMDNXYk1ORlZBMTBDRl9JSjIxbW1ObTJGYXRUMDdWNjlOTTFCaW9Jc19uaw?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-18-minist-rio-envia-vacina-contra-mpox-ao-r",
    "dataPublicacao": "2026-11-18",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Ministério envia vacina contra mpox ao Rio, que está com aplicação suspensa por falta de doses - G1",
    "tipo": "alerta_urgente",
    "resumo": "Ministério envia vacina contra mpox ao Rio, que está com aplicação suspensa por falta de doses G1",
    "linkOficial": "https://news.google.com/rss/articles/CBMi9AFBVV95cUxOamNLUm5QcFFwb2dSdnlwUXQxWlhTdVNESlRqbGZQeDllMzNxM2k5alA2dWZodFlHTlEtbXJ1X1VIU29iNUdzZGtTazFVRjlueUJaX3ZZVmQxSHgxZjJuUDV3aFJOX3JVcF9kQmJwNWlIWjR0azY0R2NpWk11cGFtR2FSRTdtWXM5eDBlQU1DSXpYMnRYai03WmdESGdyQ3U3eU96ZS04V2dYTi14OWhpZm1hMmFkRWxpTmVBOVZyM0xsT2V2XzBqaHNVMlY2V2Vsc1NvWldqWUlKTW43SWgtclBfcGN4MlZwUnlhSEZJYkEyZ2ZK0gGDAkFVX3lxTE9fWDhKRi1lU3pZWVdhWkV5Y0hGeEdlUVd0b2hnWkg2NVdZTzJ3Tk9VNEM0R0swS050TlpxNVdlTVdPZ3lPb2lfUGVpWW9JX1NhU3hkc2J2aWlBUUpfR3ljaDhIUjFNSUpNZnAtVGpzd0k4M1M5Y0g1MnNqejNISTk5cE9nOWVzRDVTOWNnWUxERUt1SGJJTlZSZWNobnB1bkVqQ0FnbW02c3FRUl8wbXhnZUpkTTBQYjhVTXAtS2lEQllkUmtTSmNWVDFVYzN5QTJObnAxNmVHUVJrWEhOUlpxeW1scEJKVEVScUlIWHNjeDhrSGMtblhOcEtCV3FEUlIwb1E?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-18-minist-rio-da-sa-de-envia-ao-munic-pio-d",
    "dataPublicacao": "2026-11-18",
    "orgaoEmissor": "SMS-Rio",
    "ufRelacionada": "RJ",
    "titulo": "Ministério da Saúde envia ao município do Rio mais mil frascos de vacina contra mpox - Governo Federal",
    "tipo": "disponibilidade_vacina",
    "resumo": "Ministério da Saúde envia ao município do Rio mais mil frascos de vacina contra mpox Governo Federal",
    "linkOficial": "https://news.google.com/rss/articles/CBMi4AFBVV95cUxQbl9qdXR0TUdTNkZIT2JIU0dOeEd5Y1VDSE5YZ0pZaGhHWTVWNFFtMEdYS2pDQXFTWURiRkh4TEdHaHd5Z19tWDRtSmYtRnBhR0VFZkJLNWdua1U0WUUta2RER0Vma25vV0lkb3RDNU1pdG5UU0ZUNER2WHM1dFRNdFhjUE1uQTJNeFNkTl9WSHR2YzVVTl9naVJJSDRIZFFvNnZxY3JuOFAwRklNdGVLZlFjXzZJbFU2cWxnMUVEcEhaNUkxQ2w0cVoxZE1OSDFiOFpuNGtobHphVllkNVhsTw?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-2026-11-18-l-der-em-casos-de-mpox-no-brasil-estado",
    "dataPublicacao": "2026-11-18",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "Líder em casos de Mpox no Brasil, estado de SP recebe mil doses da vacina contra a doença - G1",
    "tipo": "disponibilidade_vacina",
    "resumo": "Líder em casos de Mpox no Brasil, estado de SP recebe mil doses da vacina contra a doença G1",
    "linkOficial": "https://news.google.com/rss/articles/CBMi4AFBVV95cUxNNFp0WFpoeTRDdVBhalFMRThhNmxTQ1YydGhIZWZWWWEyaUJfcGoyMGhiODhqTE1OYXBvZV9mTGV3SzY3OE5UcFdzU0lHX1dtZWpWbHlZanR3Ukg5UE05N0Noa3NBQ2RucWdINTZud2ZkQ1lTclZPN3FFWnN4VG16ODc0UXZEMXdGaHNlWmtVTTZhX3lLazJoRVdPNUNKV2JSel90b3VvT3JObDItTVptMDAzWHJJUnY4WkJVQy1XWlBvQVpVNEFCczY1ZlVObW9sZDEzbGNBXzg0cXBxamcxdNIB7wFBVV95cUxQWGFrNUtmVklkeldnV2htU01haFNIdkYxS05uMDZEN21CS1lzLXVHT0RQT2lub2xZcTJObnQ0ZldhS1NPNG9LQWNBVG10NGtSODFsMEtsMnY0cUhVTFBUeExuYWFyUWxmUklyMlU3eEZCNDBBajFLTFhMbFdPYkdSbTM2SElhRkQ5dGxvMzhCbDF6T1R4R1V5RmxvbjBOdzFSSkRpTUN6bTBrNVBmQVNRb0pwRGdueUhpdFdUNm90VTF5OWpjTGhLNVl3VUZhbVNyY3M3dG8xWW11cEVlOWJlenZBamlEbFVGOWtFSmFOdw?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-2026-11-18-pbh-inicia-vacina-o-contra-mpox-para-gru",
    "dataPublicacao": "2026-11-18",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "PBH inicia vacinação contra mpox para grupos prioritários e imunização será ampliada nesta quinta-feira (19) - Prefeitura de Belo Horizonte",
    "tipo": "disponibilidade_vacina",
    "resumo": "PBH inicia vacinação contra mpox para grupos prioritários e imunização será ampliada nesta quinta-feira (19) Prefeitura de Belo Horizonte",
    "linkOficial": "https://news.google.com/rss/articles/CBMiyAFBVV95cUxObGVKcUNXWjZlUTNZalFHaWNMbjJYdTR5aHZFeHd6WmNVSWt3ZTZOYVdSU3pEWGpkNGg1MzlCdFlVdjBnQWhRd0JIZWh4WF9NTjY1TkdUYjU2ZWY3M0dGZ0wyYTZJUld1TmQ2U1VPZWo4QlNQOTBGRE1JdnRWYnZ3aHlyallBRDNuYXA0NnFHRlpYbDVQc2c5T2NrS1lIWXBvZlpWcEJ6bVlvSld4ZWNJYWhDT0dDREFYSVo2dTZlUXhSb1pWVVN6ZQ?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-sp-2026-11-18-s-o-paulo-recebe-mil-novas-doses-da-vaci",
    "dataPublicacao": "2026-11-18",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "São Paulo recebe mil novas doses da vacina contra a Mpox - agenciasp.sp.gov.br",
    "tipo": "disponibilidade_vacina",
    "resumo": "São Paulo recebe mil novas doses da vacina contra a Mpox agenciasp.sp.gov.br",
    "linkOficial": "https://news.google.com/rss/articles/CBMimwFBVV95cUxNSkYzc1Jsbm1KZFk2TXJxYVhJVGd6YmpGZEktc05fWU9weXYtcDFzTGJScFI1SGh6bC1OSWt6VFhqNlJsWlZ0SzhTZFJDVzZTMWJyV0NNcDFJcmpYblpBZVJKV0NJcnJrX3lybjVsVERZdDllWl9sNHFlanpwSXhySFo0MVo5bXhRMGt6OHJzVGFBaEp0T29sS2lsRQ?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-rj-esgotamento-2026",
    "dataPublicacao": "2026-11-18",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Histórico: Doses de vacina contra Mpox temporariamente esgotadas no Rio de Janeiro após intensa procura",
    "tipo": "alerta_urgente",
    "resumo": "A Secretaria Municipal de Saúde do Rio de Janeiro comunicou o esgotamento temporário das doses da vacina MVA-BN na rede municipal devido à alta procura no início da semana, prontamente sanado com a chegada do novo lote em 19/11.",
    "linkOficial": "https://prefeitura.rio/saude",
    "categoria": "Imunização"
  },
  {
    "id": "alert-1",
    "dataPublicacao": "2026-11-12",
    "orgaoEmissor": "Ministério da Saúde",
    "ufRelacionada": "Nacional",
    "titulo": "Vigilância Genômica confirma circulação estável de Clado IIb e ausência de Clado Ib no território nacional",
    "tipo": "nota_tecnica",
    "resumo": "A Rede Nacional de Sequenciamento Genômico da SVSA analisou mais de 800 amostras recentes de lesões, confirmando que todos os genomas identificados pertencem à linhagem Clado IIb (circulante desde 2022). Não há detecção até o momento do Clado Ib no Brasil.",
    "linkOficial": "https://www.gov.br/saude/pt-br/composicao/svsa/cnie/painel-mpox",
    "categoria": "Vigilância"
  },
  {
    "id": "alert-ms-aquisicao-lotes-2026-11-08",
    "dataPublicacao": "2026-11-08",
    "orgaoEmissor": "Ministério da Saúde",
    "ufRelacionada": "Nacional",
    "titulo": "Ministério da Saúde garante 25 mil doses de vacina contra mpox",
    "tipo": "nota_tecnica",
    "resumo": "O Ministério da Saúde formalizou a aquisição de um novo lote com 25 mil doses de vacinas contra mpox por meio de negociações internacionais e parcerias com a OPAS para abastecer a rede nacional.",
    "linkOficial": "https://news.google.com/rss/articles/CBMi4gFBVV95cUxPRmVKTFRmZHlRajRWVWcydFdJRGVyVHVTSTdjc25LLVdWT2tueWNsZXBsZkgwaTg2dXk4V09jUGZmSHNhTmh4SkFGMlNxaUNsMm1DTWFKVFNtWjdaZWxEWFlud1dfYXN4emZmbHFYNHdYNXBpaW1yUlRxNzhMczliSXl0VWFuQ0lxNlpoRVFGTXpIR1p5OFdicHhtS2pqQTkteHZYRUUycm5abW1FU05rUW9HV2xneTYwT2Y3UVhvQldrUFdpQnJGa2JsQk5vZE1LSGJ5ZVAwRDIwakVGcy1IZmZn?oc=5",
    "categoria": "Imunização"
  },
  {
    "id": "alert-2",
    "dataPublicacao": "2026-10-28",
    "orgaoEmissor": "SES-RJ",
    "ufRelacionada": "RJ",
    "titulo": "Secretaria de Saúde do Rio de Janeiro reabastece 4 polos estratégicos com doses intradérmicas de MVA-BN",
    "tipo": "disponibilidade_vacina",
    "resumo": "O Rio de Janeiro recebeu novo lote com 1.200 frascos, permitindo atendimento de até 6.000 pessoas via aplicação fracionada intradérmica (0,1 mL). O imunizante está disponível sem necessidade de agendamento no CMS Lapa e polos descentralizados para usuários cadastrados em PrEP.",
    "linkOficial": "https://www.saude.rj.gov.br",
    "categoria": "Imunização"
  },
  {
    "id": "alert-3",
    "dataPublicacao": "2026-10-15",
    "orgaoEmissor": "SES-SP",
    "ufRelacionada": "SP",
    "titulo": "São Paulo intensifica busca ativa em centros de acolhimento e unidades de referência",
    "tipo": "disponibilidade_vacina",
    "resumo": "A Secretaria de Estado da Saúde de São Paulo orientou os CTAs e CRTs a ofertarem a segunda dose da vacina MVA-BN aos usuários com mais de 28 dias da primeira aplicação para garantir consolidação da imunidade.",
    "linkOficial": "https://www.saude.sp.gov.br",
    "categoria": "Imunização"
  },
  {
    "id": "alert-4",
    "dataPublicacao": "2026-09-20",
    "orgaoEmissor": "Fiocruz",
    "ufRelacionada": "Nacional",
    "titulo": "Ensaio clínico da Fiocruz avalia eficácia duradoura da resposta celular induzida por dose fracionada",
    "tipo": "avanco_cientifico",
    "resumo": "Pesquisadores do Instituto Oswaldo Cruz (IOC/Fiocruz) demonstraram que a via intradérmica de 0,1 mL estimula memória imunológica duradoura de Linfócitos T CD4+ e CD8+, com níveis de células T de memória comparáveis ao regime subcutâneo pleno de 0,5 mL.",
    "linkOficial": "https://portal.fiocruz.br",
    "categoria": "Pesquisa e Ensaios"
  },
  {
    "id": "alert-5",
    "dataPublicacao": "2026-08-30",
    "orgaoEmissor": "OMS / OPAS",
    "ufRelacionada": "Nacional",
    "titulo": "Atualização das Diretrizes de Manejo Clínico: Redução do Estigma e Abordagem Centrada na Comunidade",
    "tipo": "nota_tecnica",
    "resumo": "A Organização Pan-Americana da Saúde enfatiza a importância de campanhas de informação sem estigmatização, articuladas diretamente com movimentos sociais e serviços de saúde sexual, garantindo privacidade e acolhimento.",
    "linkOficial": "https://www.paho.org/pt/brasil",
    "categoria": "Epidemiologia"
  }
];
