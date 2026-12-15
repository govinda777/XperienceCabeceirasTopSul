export function BedroomComboSvg() {
  return (
    <svg viewBox="0 0 88 56" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-12 w-20">
      {/* Cortina lateral */}
      <rect x="4" y="6" width="16" height="44" rx="2" fill="#EDE7DC" stroke="#9C7A54" strokeWidth="1.3" />
      <path d="M9 6V50M14 6V50" stroke="#9C7A54" strokeWidth="0.9" strokeDasharray="2 2" />
      {/* Cabeceira painel */}
      <rect x="26" y="14" width="56" height="28" rx="4" fill="#F6F3ED" stroke="#1F2421" strokeWidth="1.5" />
      <path d="M40 15V41M54 15V41M68 15V41" stroke="#C5AE74" strokeWidth="1.2" />
      {/* Cama / colchão */}
      <rect x="31" y="34" width="46" height="16" rx="3" fill="#EDE7DC" stroke="#1F2421" strokeWidth="1.5" />
      <rect x="37" y="29" width="14" height="6" rx="2" fill="#FFFFFF" stroke="#9C7A54" strokeWidth="1.1" />
      <rect x="57" y="29" width="14" height="6" rx="2" fill="#FFFFFF" stroke="#9C7A54" strokeWidth="1.1" />
    </svg>
  );
}

export function ModularExpressSvg() {
  return (
    <svg viewBox="0 0 88 56" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-12 w-20">
      {/* Módulos verticais ripados */}
      <rect x="12" y="10" width="14" height="36" rx="4" fill="#EDE7DC" stroke="#1F2421" strokeWidth="1.4" />
      <rect x="28" y="10" width="14" height="36" rx="4" fill="#F6F3ED" stroke="#1F2421" strokeWidth="1.4" />
      <rect x="44" y="10" width="14" height="36" rx="4" fill="#EDE7DC" stroke="#1F2421" strokeWidth="1.4" />
      <rect x="60" y="10" width="14" height="36" rx="4" fill="#F6F3ED" stroke="#1F2421" strokeWidth="1.4" />
      {/* Seta de encaixe rápido */}
      <path d="M78 18L83 23L78 28" stroke="#1E7A56" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="68" y1="23" x2="82" y2="23" stroke="#1E7A56" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ArchitectBlueprintSvg() {
  return (
    <svg viewBox="0 0 88 56" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-12 w-20">
      {/* Croqui arquitetônico */}
      <rect x="10" y="12" width="68" height="34" rx="2" fill="#F6F3ED" stroke="#9C7A54" strokeWidth="1.3" strokeDasharray="3 2" />
      <rect x="18" y="18" width="52" height="22" rx="2" fill="#FFFFFF" stroke="#1F2421" strokeWidth="1.4" />
      {/* Recorte de tomada */}
      <rect x="22" y="25" width="7" height="9" rx="1.5" fill="#E6F2EC" stroke="#1E7A56" strokeWidth="1.2" />
      <circle cx="25.5" cy="29.5" r="1.2" fill="#1E7A56" />
      {/* Cota superior */}
      <line x1="18" y1="7" x2="70" y2="7" stroke="#B59653" strokeWidth="1.3" />
      <path d="M18 4V10M70 4V10" stroke="#B59653" strokeWidth="1.3" />
    </svg>
  );
}

export function MeasureGuideSvg() {
  return (
    <svg
      viewBox="0 0 360 190"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full rounded-2xl border border-areia-borda bg-areia-linho/70"
      role="img"
      aria-label="Diagrama ilustrativo de medição: largura da parede, altura da cabeceira e posição das tomadas"
    >
      {/* Parede */}
      <rect x="24" y="24" width="312" height="142" rx="8" fill="#FFFFFF" stroke="#DDD5C7" strokeWidth="1.5" />

      {/* Cabeceira estofada */}
      <rect x="52" y="54" width="256" height="72" rx="6" fill="#EDE7DC" stroke="#1F2421" strokeWidth="1.6" />
      <path d="M104 56V124M156 56V124M204 56V124M256 56V124" stroke="#C5AE74" strokeWidth="1.1" />

      {/* Tomadas embutidas */}
      <rect x="66" y="76" width="14" height="20" rx="2.5" fill="#E6F2EC" stroke="#1E7A56" strokeWidth="1.3" />
      <circle cx="73" cy="83" r="1.6" fill="#1E7A56" />
      <circle cx="73" cy="89" r="1.6" fill="#1E7A56" />

      <rect x="280" y="76" width="14" height="20" rx="2.5" fill="#E6F2EC" stroke="#1E7A56" strokeWidth="1.3" />
      <circle cx="287" cy="83" r="1.6" fill="#1E7A56" />
      <circle cx="287" cy="89" r="1.6" fill="#1E7A56" />

      {/* Cama */}
      <rect x="96" y="102" width="168" height="48" rx="4" fill="#F6F3ED" stroke="#1F2421" strokeWidth="1.5" />
      <rect x="114" y="92" width="54" height="16" rx="3" fill="#FFFFFF" stroke="#9C7A54" strokeWidth="1.1" />
      <rect x="192" y="92" width="54" height="16" rx="3" fill="#FFFFFF" stroke="#9C7A54" strokeWidth="1.1" />

      {/* Cota de Largura */}
      <line x1="52" y1="38" x2="308" y2="38" stroke="#1E7A56" strokeWidth="1.5" />
      <path d="M52 34V42M308 34V42" stroke="#1E7A56" strokeWidth="1.5" />
      <rect x="136" y="29" width="88" height="18" rx="9" fill="#E6F2EC" />
      <text x="180" y="41" textAnchor="middle" fill="#1E7A56" fontSize="9.5" fontWeight="600">
        Largura (cm)
      </text>

      {/* Cota de Altura */}
      <line x1="36" y1="54" x2="36" y2="126" stroke="#9C7A54" strokeWidth="1.5" />
      <path d="M32 54H40M32 126H40" stroke="#9C7A54" strokeWidth="1.5" />
      <text x="18" y="93" fill="#9C7A54" fontSize="9" fontWeight="600" transform="rotate(-90 18 93)" textAnchor="middle">
        Altura
      </text>

      {/* Legenda tomada */}
      <text x="73" y="112" textAnchor="middle" fill="#1E7A56" fontSize="8" fontWeight="600">
        Tomada
      </text>
      <text x="287" y="112" textAnchor="middle" fill="#1E7A56" fontSize="8" fontWeight="600">
        Tomada
      </text>
    </svg>
  );
}
