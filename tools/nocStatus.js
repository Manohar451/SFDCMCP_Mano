import axios from "axios";
 
export async function getNocStatus({ loanNumber }) {
  const response = await axios.get(
    `${process.env.SF_BASE_URL}/services/apexrest/nocStatus`,
    {
      headers: {
        Authorization: `Bearer ${process.env.SF_ACCESS_TOKEN}`
      },
      params: { loanNumber }
    }
  );
 
  return response.data;
}