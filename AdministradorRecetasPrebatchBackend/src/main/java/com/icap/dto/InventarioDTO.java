package com.icap.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder

public class InventarioDTO {
    
    private String presentationId;
    private String recipeReference;
    private String comentarios;

    private String expFrom;
    private String expTo;

    private String fechaInicio;
    private String fechaFin;

    private Integer offset;
    private Integer limit;
    private String sortField;
    private Integer sortOrder;

}