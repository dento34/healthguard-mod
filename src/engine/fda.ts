export async function checkDrugOverdoseRisk(text: string): Promise<{ hasRisk: boolean; drugName?: string; extraScore: number; reason?: string }> {
  // Regex to detect common drugs associated with overdose or critical warnings
  const commonDrugsRegex = /(xanax|fentanyl|adderall|ritalin|parol|lityum|lithium|oxycodone|percocet|valium|alprazolam)/i;
  const match = text.match(commonDrugsRegex);
  
  if (!match) {
    return { hasRisk: false, extraScore: 0 };
  }

  const drugName = match[0].toLowerCase();
  
  try {
    // Query openFDA for the drug label (brand or generic)
    // We request just 1 result as we only need to check if a boxed warning or overdosage section exists
    const url = `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${drugName}"+openfda.generic_name:"${drugName}"&limit=1`;
    const response = await fetch(url);
    
    if (!response.ok) {
      return { hasRisk: false, extraScore: 0 };
    }
    
    const data = await response.json();
    if (data.results && data.results.length > 0) {
      const label = data.results[0];
      const hasBoxedWarning = label.boxed_warning && label.boxed_warning.length > 0;
      const hasOverdosage = label.overdosage && label.overdosage.length > 0;
      
      if (hasBoxedWarning || hasOverdosage) {
        return {
          hasRisk: true,
          drugName,
          extraScore: 50, // Severe risk modifier
          reason: `FDA UYARISI: ${drugName.toUpperCase()} ilacı için ölümcül risk (Boxed Warning) veya Aşırı Doz (Overdosage) uyarısı tespit edildi.`
        };
      }
    }
  } catch (e) {
    // Silently ignore fetch failures (e.g. timeout, devvit fetch errors)
    console.error("FDA API Error: ", e);
  }

  return { hasRisk: false, extraScore: 0 };
}
