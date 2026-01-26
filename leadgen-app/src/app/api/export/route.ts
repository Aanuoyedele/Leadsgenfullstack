import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { leads, format, filename } = body;

    if (!leads || !Array.isArray(leads) || leads.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Leads array is required' },
        { status: 400 }
      );
    }

    // Prepare data for export
    const exportData = leads.map((lead: any) => ({
      'Business Name': lead.name,
      'Category': lead.category,
      'Address': lead.address,
      'Phone': lead.phone || '',
      'Email': lead.email || '',
      'Website': lead.website || '',
      'Rating': lead.rating || '',
      'Reviews': lead.reviewCount || '',
      'AI Score': lead.aiScore || '',
      'Verified': lead.verified ? 'Yes' : 'No',
      'Has Website': lead.hasWebsite ? 'Yes' : 'No',
      'Has Email': lead.hasEmail ? 'Yes' : 'No',
      'Has Phone': lead.hasPhone ? 'Yes' : 'No',
    }));

    if (format === 'excel' || format === 'xlsx') {
      // Create Excel file
      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Leads');

      // Generate buffer
      const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      return new NextResponse(buffer, {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="${filename || 'leads'}.xlsx"`,
        },
      });
    } else {
      // Create CSV
      const headers = Object.keys(exportData[0]);
      const csvRows = [
        headers.join(','),
        ...exportData.map((row: any) =>
          headers.map(header => {
            let value = row[header] || '';
            // Escape commas and quotes
            if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
              value = `"${value.replace(/"/g, '""')}"`;
            }
            return value;
          }).join(',')
        ),
      ];

      const csvContent = csvRows.join('\n');

      return new NextResponse(csvContent, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="${filename || 'leads'}.csv"`,
        },
      });
    }
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to export leads' },
      { status: 500 }
    );
  }
}
